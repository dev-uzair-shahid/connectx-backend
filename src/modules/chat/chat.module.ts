import { Module } from '@nestjs/common';
import { RealtimeModule } from '../realtime/realtime.module';
import { AiChatClient } from './ai-chat.client';
import { ChatController } from './chat.controller';
import { ChatService } from './chat.service';

@Module({
  imports: [RealtimeModule],
  controllers: [ChatController],
  providers: [ChatService, AiChatClient],
})
export class ChatModule {}
