import { Body, Controller, Get, Post, Query } from '@nestjs/common';
import { ApiCreatedResponse, ApiOkResponse, ApiQuery, ApiTags } from '@nestjs/swagger';
import { AttachmentsService } from './attachments.service';
import {
  AttachmentListResponseDto,
  AttachmentPresignDto,
  AttachmentResponseDto,
} from './dto/attachment.dto';

@ApiTags('attachments')
@Controller('attachments')
export class AttachmentsController {
  constructor(private readonly attachmentsService: AttachmentsService) {}

  @Get()
  @ApiQuery({ name: 'roomId', required: false, type: String })
  @ApiOkResponse({ type: AttachmentListResponseDto })
  list(@Query('roomId') roomId?: string): AttachmentListResponseDto {
    return this.attachmentsService.list(roomId?.trim() || undefined);
  }

  @Post('presign')
  @ApiCreatedResponse({ type: AttachmentResponseDto })
  presign(@Body() dto: AttachmentPresignDto): Promise<AttachmentResponseDto> {
    return this.attachmentsService.presign(dto);
  }
}
