import { Test } from '@nestjs/testing';
import { PresenceService } from '../workspace/presence.service';
import { RealtimeGateway } from './realtime.gateway';

describe('RealtimeGateway', () => {
  let gateway: RealtimeGateway;
  let presenceService: PresenceService;

  beforeEach(async () => {
    const moduleRef = await Test.createTestingModule({
      providers: [RealtimeGateway, PresenceService],
    }).compile();

    gateway = moduleRef.get(RealtimeGateway);
    presenceService = moduleRef.get(PresenceService);
  });

  it('responds to ping with pong status ok', () => {
    const result = gateway.handlePing();
    expect(result.event).toBe('pong');
    expect(result.data.status).toBe('ok');
    expect(typeof result.data.ts).toBe('string');
  });

  it('updates presence and emits presence:update on presence:set', () => {
    const emit = jest.fn();
    gateway.server = { emit } as unknown as typeof gateway.server;

    const result = gateway.handlePresenceSet({
      userId: 'user-42',
      displayName: 'Uzair',
      status: 'away',
    });

    expect(result.event).toBe('presence:update');
    expect(result.data).toMatchObject({
      userId: 'user-42',
      displayName: 'Uzair',
      status: 'away',
    });
    expect(typeof result.data.updatedAt).toBe('string');
    expect(emit).toHaveBeenCalledWith('presence:update', result.data);
    expect(presenceService.list().users).toHaveLength(1);
  });

  it('emits delivery:receipt on delivery:ack', () => {
    const emit = jest.fn();
    gateway.server = { emit } as unknown as typeof gateway.server;

    const result = gateway.handleDeliveryAck({
      messageId: 'msg-1',
      userId: 'user-42',
      status: 'read',
    });

    expect(result.event).toBe('delivery:receipt');
    expect(result.data).toMatchObject({
      messageId: 'msg-1',
      userId: 'user-42',
      status: 'read',
    });
    expect(typeof result.data.at).toBe('string');
    expect(emit).toHaveBeenCalledWith('delivery:receipt', result.data);
  });
});
