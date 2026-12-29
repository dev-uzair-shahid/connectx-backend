import { Test } from '@nestjs/testing';
import type { Server, Socket } from 'socket.io';
import { RealtimeGateway } from './realtime.gateway';

describe('RealtimeGateway', () => {
  let gateway: RealtimeGateway;

  beforeEach(async () => {
    const moduleRef = await Test.createTestingModule({
      providers: [RealtimeGateway],
    }).compile();

    gateway = moduleRef.get(RealtimeGateway);
  });

  it('responds to ping with pong status ok', () => {
    const result = gateway.handlePing();
    expect(result.event).toBe('pong');
    expect(result.data.status).toBe('ok');
    expect(typeof result.data.ts).toBe('string');
  });

  it('joins a room and emits room:joined', () => {
    const join = jest.fn();
    const emit = jest.fn();
    const client = { join, emit } as unknown as Socket;

    gateway.handleRoomJoin(client, { roomId: 'engineering' });

    expect(join).toHaveBeenCalledWith('engineering');
    expect(emit).toHaveBeenCalledWith('room:joined', { roomId: 'engineering' });
  });

  it('emits room:error when joining with an empty roomId', () => {
    const join = jest.fn();
    const emit = jest.fn();
    const client = { join, emit } as unknown as Socket;

    gateway.handleRoomJoin(client, { roomId: '   ' });

    expect(join).not.toHaveBeenCalled();
    expect(emit).toHaveBeenCalledWith('room:error', { message: 'roomId is required' });
  });

  it('broadcasts room:message to the target room', () => {
    const roomEmit = jest.fn();
    const to = jest.fn().mockReturnValue({ emit: roomEmit });
    gateway.server = { to } as unknown as Server;

    const client = { emit: jest.fn() } as unknown as Socket;
    gateway.handleRoomMessage(client, {
      roomId: 'general',
      sender: 'Alice',
      text: 'Hello room!',
    });

    expect(to).toHaveBeenCalledWith('general');
    expect(roomEmit).toHaveBeenCalledWith(
      'room:message',
      expect.objectContaining({
        roomId: 'general',
        sender: 'Alice',
        text: 'Hello room!',
      }),
    );
  });

  it('emitRoomMessage emits to server room when server is initialized', () => {
    const roomEmit = jest.fn();
    const to = jest.fn().mockReturnValue({ emit: roomEmit });
    gateway.server = { to } as unknown as Server;

    const message = {
      id: 'msg-1',
      roomId: 'ai-copilot',
      sender: 'Bob',
      text: 'Testing broadcast',
      createdAt: '2026-12-23T00:00:00.000Z',
    };
    gateway.emitRoomMessage('ai-copilot', message);

    expect(to).toHaveBeenCalledWith('ai-copilot');
    expect(roomEmit).toHaveBeenCalledWith('room:message', message);
  });
});
