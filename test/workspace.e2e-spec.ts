import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { configureApp } from '../src/app.setup';
import {
  AiAttachmentsClient,
  type AiAttachmentSummarizeInput,
} from '../src/modules/workspace/ai-attachments.client';

describe('Workspace API (e2e)', () => {
  let app: INestApplication;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(AiAttachmentsClient)
      .useValue({
        summarize: async (input: AiAttachmentSummarizeInput) => ({
          filename: input.filename,
          category: input.mimeType.startsWith('image/') ? 'image' : 'document',
          summary: `Mocked AI summary for ${input.filename}`,
          safetyNote: 'No executable or script indicators detected.',
          model: 'fake-model',
          promptVersion: 'v1',
        }),
      })
      .compile();

    app = moduleRef.createNestApplication();
    configureApp(app);
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('POST and GET /api/v1/presence round-trips user presence', async () => {
    const upsertRes = await request(app.getHttpServer())
      .post('/api/v1/presence')
      .send({ userId: 'user-1', displayName: 'Uzair Shahid', status: 'online' })
      .expect(200);

    expect(upsertRes.body).toMatchObject({
      userId: 'user-1',
      displayName: 'Uzair Shahid',
      status: 'online',
    });
    expect(typeof upsertRes.body.updatedAt).toBe('string');

    const listRes = await request(app.getHttpServer()).get('/api/v1/presence').expect(200);
    expect(listRes.body.users).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          userId: 'user-1',
          displayName: 'Uzair Shahid',
          status: 'online',
        }),
      ]),
    );
  });

  it('POST and GET /api/v1/attachments validates and presigns metadata', async () => {
    const createdRes = await request(app.getHttpServer())
      .post('/api/v1/attachments/presign')
      .send({
        roomId: 'general',
        filename: 'sprint-notes.md',
        mimeType: 'text/markdown',
        sizeBytes: 1024,
        textPreview: 'Sprint goals and receipts',
      })
      .expect(201);

    expect(createdRes.body).toMatchObject({
      roomId: 'general',
      filename: 'sprint-notes.md',
      mimeType: 'text/markdown',
      sizeBytes: 1024,
      category: 'document',
      status: 'ready',
      summary: 'Mocked AI summary for sprint-notes.md',
      safetyNote: 'No executable or script indicators detected.',
    });

    const listRes = await request(app.getHttpServer())
      .get('/api/v1/attachments')
      .query({ roomId: 'general' })
      .expect(200);

    expect(listRes.body.items).toHaveLength(1);
    expect(listRes.body.items[0].attachmentId).toBe(createdRes.body.attachmentId);
  });

  it('POST /api/v1/attachments/presign returns 400 for disallowed MIME or oversized files', async () => {
    const badMime = await request(app.getHttpServer())
      .post('/api/v1/attachments/presign')
      .send({
        roomId: 'general',
        filename: 'script.sh',
        mimeType: 'application/x-sh',
        sizeBytes: 128,
      })
      .expect(400);
    expect(badMime.body.error.code).toBe('BAD_REQUEST');

    const tooLarge = await request(app.getHttpServer())
      .post('/api/v1/attachments/presign')
      .send({
        roomId: 'general',
        filename: 'huge.pdf',
        mimeType: 'application/pdf',
        sizeBytes: 30_000_000,
      })
      .expect(400);
    expect(tooLarge.body.error.code).toBe('BAD_REQUEST');
  });
});
