import { randomUUID } from 'node:crypto';
import { Logger } from '@nestjs/common';
import {
  ConnectedSocket,
  MessageBody,
  OnGatewayConnection,
  OnGatewayDisconnect,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import type { Server, Socket } from 'socket.io';

export interface RoomJoinPayload {
  roomId?: string;
}

export interface RoomMessagePayload {
  id: string;
  roomId: string;
  sender: string;
  text: string;
  createdAt: string;
}

export interface IncomingRoomMessagePayload {
  id?: string;
  roomId?: string;
  sender?: string;
  text?: string;
  createdAt?: string;
}

/** Real-time Socket.IO gateway for chat, presence, receipts and notifications. */
@WebSocketGateway({ namespace: '/ws', cors: { origin: true, credentials: true } })
export class RealtimeGateway implements OnGatewayConnection, OnGatewayDisconnect {
  private readonly logger = new Logger(RealtimeGateway.name);

  @WebSocketServer()
  server!: Server;

  handleConnection(client: Socket): void {
    this.logger.log(`Client connected: ${client.id}`);
  }

  handleDisconnect(client: Socket): void {
    this.logger.log(`Client disconnected: ${client.id}`);
  }

  @SubscribeMessage('ping')
  handlePing(): { event: string; data: { status: 'ok'; ts: string } } {
    return { event: 'pong', data: { status: 'ok', ts: new Date().toISOString() } };
  }

  @SubscribeMessage('room:join')
  handleRoomJoin(
    @ConnectedSocket() client: Socket,
    @MessageBody() payload: RoomJoinPayload | string,
  ): void {
    const rawRoomId = typeof payload === 'string' ? payload : payload?.roomId;
    const roomId = typeof rawRoomId === 'string' ? rawRoomId.trim() : '';
    if (!roomId) {
      client.emit('room:error', { message: 'roomId is required' });
      return;
    }

    void client.join(roomId);
    client.emit('room:joined', { roomId });
  }

  @SubscribeMessage('room:message')
  handleRoomMessage(
    @ConnectedSocket() client: Socket,
    @MessageBody() payload: IncomingRoomMessagePayload,
  ): void {
    const roomId = typeof payload?.roomId === 'string' ? payload.roomId.trim() : '';
    const sender = typeof payload?.sender === 'string' ? payload.sender.trim() : '';
    const text = typeof payload?.text === 'string' ? payload.text.trim() : '';

    if (!roomId || !sender || !text) {
      client.emit('room:error', { message: 'roomId, sender, and text are required' });
      return;
    }

    const message: RoomMessagePayload = {
      id: payload.id ?? randomUUID(),
      roomId,
      sender,
      text,
      createdAt: payload.createdAt ?? new Date().toISOString(),
    };
    this.emitRoomMessage(roomId, message);
  }

  emitRoomMessage(roomId: string, message: RoomMessagePayload): void {
    if (!this.server) return;
    this.server.to(roomId).emit('room:message', message);
  }
}
