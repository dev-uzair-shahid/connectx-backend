import { BadGatewayException, Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { AppConfig } from '../../config/env.validation';
import type { ChatTone, SuggestReplyResponseDto } from './dto/suggest-reply.dto';

export interface AiChatSuggestPayload {
  roomId: string;
  messages: Array<{ sender: string; text: string }>;
  tone: ChatTone;
}

/** HTTP client calling connectx-service /api/v1/chat/suggest with X-Internal-Api-Key. */
@Injectable()
export class AiChatClient {
  private readonly logger = new Logger(AiChatClient.name);

  constructor(private readonly config: ConfigService<AppConfig, true>) {}

  async suggest(
    payload: AiChatSuggestPayload,
    requestId?: string,
  ): Promise<SuggestReplyResponseDto> {
    const baseUrl = this.config.get('AI_SERVICE_URL', { infer: true });
    const apiKey = this.config.get('AI_SERVICE_API_KEY', { infer: true });

    if (!baseUrl || !apiKey) {
      throw new BadGatewayException('AI service configuration is missing');
    }

    let response: Response;
    try {
      response = await fetch(`${baseUrl}/api/v1/chat/suggest`, {
        method: 'POST',
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/json',
          'X-Internal-Api-Key': apiKey,
          ...(requestId ? { 'X-Request-Id': requestId } : {}),
        },
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(15_000),
      });
    } catch (error) {
      this.logger.error(
        `Failed to reach AI service: ${error instanceof Error ? error.message : String(error)}`,
      );
      throw new BadGatewayException('AI service is unavailable');
    }

    if (!response.ok) {
      const errorText = await response.text().catch(() => '');
      this.logger.warn(`AI service returned ${response.status}: ${errorText.slice(0, 200)}`);
      throw new BadGatewayException(`AI service returned status ${response.status}`);
    }

    return (await response.json()) as SuggestReplyResponseDto;
  }
}
