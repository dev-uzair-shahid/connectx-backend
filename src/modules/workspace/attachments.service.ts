import { randomUUID } from 'node:crypto';
import { BadRequestException, Injectable } from '@nestjs/common';
import { AiAttachmentsClient } from './ai-attachments.client';
import {
  ALLOWED_ATTACHMENT_MIME_TYPES,
  type AttachmentListResponseDto,
  type AttachmentPresignDto,
  type AttachmentResponseDto,
  MAX_ATTACHMENT_SIZE_BYTES,
} from './dto/attachment.dto';

const MAX_ATTACHMENTS = 500;
const ALLOWED_MIME_SET = new Set<string>(ALLOWED_ATTACHMENT_MIME_TYPES);

function inferCategoryFromMime(mimeType: string): string {
  if (mimeType.startsWith('image/')) return 'image';
  if (mimeType === 'application/json') return 'code';
  return 'document';
}

@Injectable()
export class AttachmentsService {
  private readonly items = new Map<string, AttachmentResponseDto>();

  constructor(private readonly aiClient: AiAttachmentsClient) {}

  list(roomId?: string): AttachmentListResponseDto {
    const all = Array.from(this.items.values()).reverse();
    const filtered = roomId ? all.filter((item) => item.roomId === roomId) : all;
    return { items: filtered };
  }

  async presign(dto: AttachmentPresignDto): Promise<AttachmentResponseDto> {
    const normalizedMime = dto.mimeType.trim().toLowerCase().split(';', 1)[0];
    if (!ALLOWED_MIME_SET.has(normalizedMime)) {
      throw new BadRequestException(
        `Unsupported mimeType "${dto.mimeType}". Allowed: ${ALLOWED_ATTACHMENT_MIME_TYPES.join(', ')}`,
      );
    }

    if (dto.sizeBytes < 1 || dto.sizeBytes > MAX_ATTACHMENT_SIZE_BYTES) {
      throw new BadRequestException(
        `Attachment sizeBytes must be between 1 and ${MAX_ATTACHMENT_SIZE_BYTES}`,
      );
    }

    const aiResult = await this.aiClient.summarize({
      filename: dto.filename.trim(),
      mimeType: normalizedMime,
      sizeBytes: dto.sizeBytes,
      ...(dto.textPreview !== undefined ? { textPreview: dto.textPreview } : {}),
    });

    const record: AttachmentResponseDto = {
      attachmentId: `att_${randomUUID()}`,
      roomId: dto.roomId.trim(),
      filename: dto.filename.trim(),
      mimeType: normalizedMime,
      sizeBytes: dto.sizeBytes,
      category: aiResult?.category ?? inferCategoryFromMime(normalizedMime),
      status: 'ready',
      summary: aiResult?.summary ?? null,
      safetyNote: aiResult?.safetyNote ?? 'AI summary unavailable; metadata validated',
      createdAt: new Date().toISOString(),
    };

    if (this.items.size >= MAX_ATTACHMENTS) {
      const oldestKey = this.items.keys().next().value;
      if (oldestKey !== undefined) {
        this.items.delete(oldestKey);
      }
    }
    this.items.set(record.attachmentId, record);

    return record;
  }
}
