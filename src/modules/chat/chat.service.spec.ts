import { BadRequestException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { RealtimeGateway } from '../realtime/realtime.gateway';
import { AiChatClient } from './ai-chat.client';
import { ChatService } from './chat.service';

describe('ChatService', () => {
  let service: ChatService;
  let emitRoomMessage: jest.Mock;
  let suggestMock: jest.Mock;

  beforeEach(async () => {
    emitRoomMessage = jest.fn();
    suggestMock = jest.fn().mockResolvedValue({
      suggestions: ['Sounds good!', 'On it.', 'Will check shortly.'],
      summary: '#general (1 msg): Alice shared "Hello".',
      model: 'fake-model',
      promptVersion: 'chat_suggest@v1',
    });

    const moduleRef = await Test.createTestingModule({
      providers: [
        ChatService,
        { provide: RealtimeGateway, useValue: { emitRoomMessage } },
        { provide: AiChatClient, useValue: { suggest: suggestMock } },
      ],
    }).compile();

    service = moduleRef.get(ChatService);
  });

  it('stores posted messages per room and emits via RealtimeGateway', () => {
    const created = service.postMessage('general', { sender: 'Alice', text: 'Hello' });

    expect(created).toMatchObject({
      roomId: 'general',
      sender: 'Alice',
      text: 'Hello',
    });
    expect(typeof created.id).toBe('string');
    expect(typeof created.createdAt).toBe('string');
    expect(service.listMessages('general')).toEqual([created]);
    expect(emitRoomMessage).toHaveBeenCalledWith('general', created);
  });

  it('bounds stored messages per room to 100 entries', () => {
    for (let i = 1; i <= 105; i += 1) {
      service.postMessage('engineering', { sender: 'Bot', text: `msg-${i}` });
    }
    const messages = service.listMessages('engineering');
    expect(messages).toHaveLength(100);
    expect(messages[0]?.text).toBe('msg-6');
    expect(messages[99]?.text).toBe('msg-105');
  });

  it('suggests replies using latest room messages', async () => {
    service.postMessage('general', { sender: 'Alice', text: 'Status update?' });

    const res = await service.suggestReply('general', { tone: 'friendly' }, 'req-123');

    expect(suggestMock).toHaveBeenCalledWith(
      {
        roomId: 'general',
        messages: [{ sender: 'Alice', text: 'Status update?' }],
        tone: 'friendly',
      },
      'req-123',
    );
    expect(res.suggestions).toHaveLength(3);
  });

  it('uses fallback messages when room is empty', async () => {
    await service.suggestReply('new-room', {
      tone: 'professional',
      messages: [{ sender: 'Bob', text: 'Need a quick review.' }],
    });

    expect(suggestMock).toHaveBeenCalledWith(
      {
        roomId: 'new-room',
        messages: [{ sender: 'Bob', text: 'Need a quick review.' }],
        tone: 'professional',
      },
      undefined,
    );
  });

  it('throws BadRequestException when room is empty and no fallback messages provided', async () => {
    await expect(service.suggestReply('empty', {})).rejects.toThrow(BadRequestException);
    expect(suggestMock).not.toHaveBeenCalled();
  });
});
