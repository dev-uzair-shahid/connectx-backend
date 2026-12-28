import { Injectable, Logger, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { AppConfig } from '../../config/env.validation';

export interface AiAttachmentSummarizeInput {
  filename: string;
  mimeType: string;
  sizeBytes: number;
  textPreview?: string;
}

export interface AiAttachmentSummarizeResult {
  filename: string;
  category: string;
  summary: string;
  safetyNote: string;
  model: string;
  promptVersion: string;
}

@Injectable()
export class AiAttachmentsClient {
  private readonly logger = new Logger(AiAttachmentsClient.name);

  constructor(private readonly config: ConfigService<AppConfig, true>) {}

  async summarize(input: AiAttachmentSummarizeInput): Promise<AiAttachmentSummarizeResult | null> {
    const baseUrl = this.config.get('AI_SERVICE_URL', { infer: true });
    if (!baseUrl) {
      this.logger.debug('AI_SERVICE_URL is not configured; skipping AI attachment summary');
      return null;
    }

    const apiKey = this.config.get('AI_SERVICE_API_KEY', { infer: true });
    const endpoint = `${baseUrl.replace(/\/$/, '')}/api/v1/attachments/summarize`;

    let response: Response;
    try {
      response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
          ...(apiKey ? { 'X-Internal-Api-Key': apiKey } : {}),
        },
        body: JSON.stringify(input),
        signal: AbortSignal.timeout(5000),
      });
    } catch (error) {
      this.logger.warn(
        `AI attachment summarize request failed: ${error instanceof Error ? error.message : String(error)}`,
      );
      throw new ServiceUnavailableException('AI attachment summarization service is unavailable');
    }

    if (!response.ok) {
      this.logger.warn(`AI attachment summarize returned HTTP ${response.status}`);
      throw new ServiceUnavailableException('AI attachment summarization service returned an error');
    }

    return (await response.json()) as AiAttachmentSummarizeResult;
  }
}
