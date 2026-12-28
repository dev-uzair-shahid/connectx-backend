import { Module } from '@nestjs/common';
import { AiAttachmentsClient } from './ai-attachments.client';
import { AttachmentsController } from './attachments.controller';
import { AttachmentsService } from './attachments.service';
import { PresenceController } from './presence.controller';
import { PresenceService } from './presence.service';

@Module({
  controllers: [PresenceController, AttachmentsController],
  providers: [PresenceService, AttachmentsService, AiAttachmentsClient],
  exports: [PresenceService, AttachmentsService, AiAttachmentsClient],
})
export class WorkspaceModule {}
