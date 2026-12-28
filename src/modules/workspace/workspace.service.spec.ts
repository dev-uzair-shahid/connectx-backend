import { BadRequestException, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { AppConfig } from '../../config/env.validation';
import { AiAttachmentsClient } from './ai-attachments.client';
import { AttachmentsService } from './attachments.service';
import { PresenceService } from './presence.service';

describe('PresenceService', () => {
  it('upserts and lists presence entries with bounded capacity', () => {
    const service = new PresenceService();
    const first = service.upsert({
      userId: 'user-1',
      displayName: 'Alice',
      status: 'online',
    });
    expect(first).toMatchObject({ userId: 'user-1', displayName: 'Alice', status: 'online' });

    const updated = service.upsert({
      userId: 'user-1',
      displayName: 'Alice',
      status: 'away',
    });
    expect(updated.status).toBe('away');
    expect(service.list().users).toHaveLength(1);
  });
});

describe('AttachmentsService', () => {
  it('rejects disallowed MIME types with BadRequestException', async () => {
    const aiClient = {
      summarize: jest.fn(),
    } as unknown as AiAttachmentsClient;
    const service = new AttachmentsService(aiClient);

    await expect(
      service.presign({
        roomId: 'general',
        filename: 'payload.exe',
        mimeType: 'application/x-msdownload',
        sizeBytes: 1024,
      }),
    ).rejects.toThrow(BadRequestException);
    expect(aiClient.summarize).not.toHaveBeenCalled();
  });

  it('falls back gracefully when AI client returns null', async () => {
    const aiClient = {
      summarize: jest.fn().mockResolvedValue(null),
    } as unknown as AiAttachmentsClient;
    const service = new AttachmentsService(aiClient);

    const created = await service.presign({
      roomId: 'general',
      filename: 'notes.md',
      mimeType: 'text/markdown',
      sizeBytes: 512,
    });

    expect(created).toMatchObject({
      roomId: 'general',
      filename: 'notes.md',
      mimeType: 'text/markdown',
      category: 'document',
      status: 'ready',
      summary: null,
      safetyNote: 'AI summary unavailable; metadata validated',
    });
    expect(service.list('general').items).toHaveLength(1);
  });

  it('persists AI summary and safetyNote when AI client succeeds', async () => {
    const aiClient = {
      summarize: jest.fn().mockResolvedValue({
        filename: 'diagram.png',
        category: 'image',
        summary: "Image attachment 'diagram.png' (2048 bytes, image/png) ready for preview.",
        safetyNote: 'No executable or script indicators detected.',
        model: 'fake-model',
        promptVersion: 'v1',
      }),
    } as unknown as AiAttachmentsClient;
    const service = new AttachmentsService(aiClient);

    const created = await service.presign({
      roomId: 'design',
      filename: 'diagram.png',
      mimeType: 'image/png',
      sizeBytes: 2048,
    });

    expect(created.category).toBe('image');
    expect(created.summary).toContain('diagram.png');
    expect(created.safetyNote).toContain('No executable');
  });
});

describe('AiAttachmentsClient', () => {
  it('returns null when AI_SERVICE_URL is not configured', async () => {
    const config = {
      get: jest.fn().mockReturnValue(undefined),
    } as unknown as ConfigService<AppConfig, true>;
    const client = new AiAttachmentsClient(config);

    await expect(
      client.summarize({ filename: 'a.txt', mimeType: 'text/plain', sizeBytes: 10 }),
    ).resolves.toBeNull();
  });

  it('throws ServiceUnavailableException when configured AI service is unreachable', async () => {
    const config = {
      get: jest.fn((key: string) =>
        key === 'AI_SERVICE_URL' ? 'http://localhost:8010' : 'secret-key',
      ),
    } as unknown as ConfigService<AppConfig, true>;
    const fetchSpy = jest
      .spyOn(globalThis, 'fetch')
      .mockRejectedValue(new TypeError('connect ECONNREFUSED'));
    const client = new AiAttachmentsClient(config);

    await expect(
      client.summarize({ filename: 'a.txt', mimeType: 'text/plain', sizeBytes: 10 }),
    ).rejects.toThrow(ServiceUnavailableException);

    fetchSpy.mockRestore();
  });
});
