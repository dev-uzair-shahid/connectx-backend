import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Req,
} from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiCreatedResponse,
  ApiOkResponse,
  ApiTags,
} from '@nestjs/swagger';
import type { Request } from 'express';
import { REQUEST_ID_HEADER } from '../../common/middleware/request-id.middleware';
import { ChatService } from './chat.service';
import { ChatMessageDto, SendMessageDto } from './dto/send-message.dto';
import { SuggestReplyDto, SuggestReplyResponseDto } from './dto/suggest-reply.dto';

@ApiTags('chat')
@Controller('rooms/:roomId')
export class ChatController {
  constructor(private readonly chatService: ChatService) {}

  @Get('messages')
  @ApiOkResponse({ type: [ChatMessageDto] })
  @ApiBadRequestResponse({ description: 'Invalid roomId' })
  listMessages(@Param('roomId') roomId: string): ChatMessageDto[] {
    return this.chatService.listMessages(roomId);
  }

  @Post('messages')
  @HttpCode(HttpStatus.CREATED)
  @ApiCreatedResponse({ type: ChatMessageDto })
  @ApiBadRequestResponse({ description: 'Validation error' })
  postMessage(
    @Param('roomId') roomId: string,
    @Body() dto: SendMessageDto,
  ): ChatMessageDto {
    return this.chatService.postMessage(roomId, dto);
  }

  @Post('suggest-reply')
  @HttpCode(HttpStatus.OK)
  @ApiOkResponse({ type: SuggestReplyResponseDto })
  @ApiBadRequestResponse({ description: 'No messages available to suggest replies for' })
  suggestReply(
    @Param('roomId') roomId: string,
    @Body() dto: SuggestReplyDto,
    @Req() req: Request,
  ): Promise<SuggestReplyResponseDto> {
    const requestId = req.headers[REQUEST_ID_HEADER] as string | undefined;
    return this.chatService.suggestReply(roomId, dto, requestId);
  }
}
