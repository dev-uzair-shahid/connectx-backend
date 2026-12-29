import { Logger, Optional } from '@nestjs/common';
import {
  MessageBody,
  OnGatewayConnection,
  OnGatewayDisconnect,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import type { Server, Socket } from 'socket.io';
import type { PresenceStatus, PresenceUserDto } from '../workspace/dto/presence.dto';
import { PresenceService } from '../workspace/presence.service';

export interface PresenceSetPayload {
  userId: string;
  displayName?: string;
  status: PresenceStatus;
}

export interface DeliveryAckPayload {
  messageId: string;
  userId: string;
  status: 'delivered' | 'read';
}

export interface DeliveryReceipt {
  messageId: string;
  userId: string;
  status: 'delivered' | 'read';
  at: string;
}

/** Real-time Socket.IO gateway for chat, presence, receipts and notifications. */
@WebSocketGateway({ namespace: '/ws', cors: { origin: true, credentials: true } })
export class RealtimeGateway implements OnGatewayConnection, OnGatewayDisconnect {
  private readonly logger = new Logger(RealtimeGateway.name);

  @WebSocketServer()
  server?: Server;

  constructor(@Optional() private readonly presenceService?: PresenceService) {}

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

  @SubscribeMessage('presence:set')
  handlePresenceSet(
    @MessageBody() payload: PresenceSetPayload,
  ): { event: string; data: PresenceUserDto } {
    const displayName = payload.displayName?.trim() || payload.userId;
    const record: PresenceUserDto = this.presenceService
      ? this.presenceService.upsert({
          userId: payload.userId,
          displayName,
          status: payload.status,
        })
      : {
          userId: payload.userId,
          displayName,
          status: payload.status,
          updatedAt: new Date().toISOString(),
        };

    this.server?.emit('presence:update', record);
    return { event: 'presence:update', data: record };
  }

  @SubscribeMessage('delivery:ack')
  handleDeliveryAck(
    @MessageBody() payload: DeliveryAckPayload,
  ): { event: string; data: DeliveryReceipt } {
    const receipt: DeliveryReceipt = {
      messageId: payload.messageId,
      userId: payload.userId,
      status: payload.status,
      at: new Date().toISOString(),
    };

    this.server?.emit('delivery:receipt', receipt);
    return { event: 'delivery:receipt', data: receipt };
  }
}
