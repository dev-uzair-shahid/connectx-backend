import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsInt, IsNotEmpty, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';

export const MAX_ATTACHMENT_SIZE_BYTES = 26_214_400; // 25 MiB

export const ALLOWED_ATTACHMENT_MIME_TYPES = [
  'image/png',
  'image/jpeg',
  'image/webp',
  'application/pdf',
  'text/plain',
  'text/markdown',
  'application/json',
] as const;

export class AttachmentPresignDto {
  @ApiProperty({ example: 'general' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(64)
  roomId!: string;

  @ApiProperty({ example: 'notes.md' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  filename!: string;

  @ApiProperty({ example: 'text/markdown' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(128)
  mimeType!: string;

  @ApiProperty({ minimum: 1, maximum: MAX_ATTACHMENT_SIZE_BYTES, example: 1024 })
  @IsInt()
  @Min(1)
  @Max(MAX_ATTACHMENT_SIZE_BYTES)
  sizeBytes!: number;

  @ApiPropertyOptional({ example: 'Meeting notes for sprint review.' })
  @IsOptional()
  @IsString()
  @MaxLength(4000)
  textPreview?: string;
}

export class AttachmentResponseDto {
  @ApiProperty({ example: 'att_01J000000000' })
  attachmentId!: string;

  @ApiProperty({ example: 'general' })
  roomId!: string;

  @ApiProperty({ example: 'notes.md' })
  filename!: string;

  @ApiProperty({ example: 'text/markdown' })
  mimeType!: string;

  @ApiProperty({ example: 1024 })
  sizeBytes!: number;

  @ApiProperty({ example: 'document' })
  category!: string;

  @ApiProperty({ enum: ['ready'], example: 'ready' })
  status!: 'ready';

  @ApiProperty({ type: String, nullable: true, example: 'Document summary' })
  summary!: string | null;

  @ApiProperty({ example: 'No executable or script indicators detected.' })
  safetyNote!: string;

  @ApiProperty({ example: '2026-12-28T05:30:00.000Z' })
  createdAt!: string;
}

export class AttachmentListResponseDto {
  @ApiProperty({ type: [AttachmentResponseDto] })
  items!: AttachmentResponseDto[];
}
