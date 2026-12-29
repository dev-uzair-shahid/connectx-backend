import { randomUUID } from 'node:crypto';
import { BadRequestException, Injectable } from '@nestjs/common';
import { RealtimeGateway } from '../realtime/realtime.gateway';
import { AiChatClient } from './ai-chat.client';
import type { ChatMessageDto, SendMessageDto } from './dto/send-message.dto';
import type { SuggestReplyDto, SuggestReplyResponseDto } from './dto/suggest-reply.dto';

const MAX_MESSAGES_PER_ROOM = 100;
const CONTEXT_WINDOW_SIZE = 20;

@Injectable()
export class ChatService {
  private readonly rooms = new Map<string, ChatMessageDto[]>();

  constructor(
    private readonly realtimeGateway: RealtimeGateway,
    private readonly aiChatClient: AiChatClient,
  ) {}

  listMessages(roomId: string): ChatMessageDto[] {
    const normalizedRoom = this.normalizeRoomId(roomId);
    const messages = this.rooms.get(normalizedRoom) ?? [];
    return [...messages];
  }

  postMessage(roomId: string, dto: SendMessageDto): ChatMessageDto {
    const normalizedRoom = this.normalizeRoomId(roomId);
    const message: ChatMessageDto = {
      id: randomUUID(),
      roomId: normalizedRoom,
      sender: dto.sender,
      text: dto.text,
      createdAt: new Date().toISOString(),
    };

    const existing = this.rooms.get(normalizedRoom) ?? [];
    const updated = [...existing, message];
    if (updated.length > MAX_MESSAGES_PER_ROOM) {
      updated.splice(0, updated.length - MAX_MESSAGES_PER_ROOM);
    }
    this.rooms.set(normalizedRoom, updated);

    this.realtimeGateway.emitRoomMessage(normalizedRoom, message);
    return message;
  }

  async suggestReply(
    roomId: string,
    dto: SuggestReplyDto,
    requestId?: string,
  ): Promise<SuggestReplyResponseDto> {
    const normalizedRoom = this.normalizeRoomId(roomId);
    const roomMessages = this.rooms.get(normalizedRoom) ?? [];

    const contextMessages =
      roomMessages.length > 0
        ? roomMessages.slice(-CONTEXT_WINDOW_SIZE).map((msg) => ({
            sender: msg.sender,
            text: msg.text,
          }))
        : dto.messages?.map((msg) => ({
            sender: msg.sender,
            text: msg.text,
          }));

    if (!contextMessages || contextMessages.length === 0) {
      throw new BadRequestException(
        'Room has no messages and no fallback messages were provided',
      );
    }

    return this.aiChatClient.suggest(
      {
        roomId: normalizedRoom,
        messages: contextMessages,
        tone: dto.tone ?? 'concise',
      },
      requestId,
    );
  }

  private normalizeRoomId(roomId: string): string {
    const normalized = roomId.trim();
    if (!normalized || normalized.length > 64) {
      throw new BadRequestException('roomId must be between 1 and 64 characters');
    }
    return normalized;
  }
}
