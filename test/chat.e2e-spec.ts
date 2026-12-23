import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { configureApp } from '../src/app.setup';
import { AiChatClient, type AiChatSuggestPayload } from '../src/modules/chat/ai-chat.client';

describe('Chat API (e2e)', () => {
  let app: INestApplication;
  const mockAiClient = {
    suggest: jest.fn(async (payload: AiChatSuggestPayload) => ({
      suggestions: [
        `[${payload.tone}] Reply 1 to ${payload.messages[payload.messages.length - 1]?.sender ?? 'team'}`,
        `[${payload.tone}] Reply 2`,
        `[${payload.tone}] Reply 3`,
      ],
      summary: `#${payload.roomId} summary`,
      model: 'fake-model',
      promptVersion: 'chat_suggest@v1',
    })),
  };

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(AiChatClient)
      .useValue(mockAiClient)
      .compile();

    app = moduleRef.createNestApplication();
    configureApp(app);
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  beforeEach(() => {
    mockAiClient.suggest.mockClear();
  });

  it('lists, posts, and suggests replies for a room offline', async () => {
    const initial = await request(app.getHttpServer())
      .get('/api/v1/rooms/general/messages')
      .expect(200);
    expect(initial.body).toEqual([]);

    const created = await request(app.getHttpServer())
      .post('/api/v1/rooms/general/messages')
      .send({ sender: 'Alice', text: 'Can someone check staging logs?' })
      .expect(201);

    expect(created.body).toMatchObject({
      roomId: 'general',
      sender: 'Alice',
      text: 'Can someone check staging logs?',
    });
    expect(typeof created.body.id).toBe('string');
    expect(typeof created.body.createdAt).toBe('string');

    const listed = await request(app.getHttpServer())
      .get('/api/v1/rooms/general/messages')
      .expect(200);
    expect(listed.body).toHaveLength(1);
    expect(listed.body[0].id).toBe(created.body.id);

    const suggested = await request(app.getHttpServer())
      .post('/api/v1/rooms/general/suggest-reply')
      .send({ tone: 'friendly' })
      .expect(200);

    expect(suggested.body).toMatchObject({
      summary: '#general summary',
      model: 'fake-model',
      promptVersion: 'chat_suggest@v1',
    });
    expect(suggested.body.suggestions).toHaveLength(3);
    expect(mockAiClient.suggest).toHaveBeenCalledWith(
      {
        roomId: 'general',
        tone: 'friendly',
        messages: [{ sender: 'Alice', text: 'Can someone check staging logs?' }],
      },
      expect.any(String),
    );
  });

  it('validates message payloads and empty room suggest-reply requests', async () => {
    const invalidMsg = await request(app.getHttpServer())
      .post('/api/v1/rooms/general/messages')
      .send({ sender: '   ', text: '' })
      .expect(400);
    expect(invalidMsg.body.error.code).toBe('BAD_REQUEST');

    const emptySuggest = await request(app.getHttpServer())
      .post('/api/v1/rooms/empty-room/suggest-reply')
      .send({})
      .expect(400);
    expect(emptySuggest.body.error.code).toBe('BAD_REQUEST');

    const fallbackSuggest = await request(app.getHttpServer())
      .post('/api/v1/rooms/empty-room/suggest-reply')
      .send({
        tone: 'professional',
        messages: [{ sender: 'Bob', text: 'Please confirm rollout.' }],
      })
      .expect(200);
    expect(fallbackSuggest.body.suggestions[0]).toContain('[professional]');
  });
});
