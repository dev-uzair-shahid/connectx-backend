import { Test } from '@nestjs/testing';
import { RealtimeGateway } from './realtime.gateway';

describe('RealtimeGateway', () => {
  let gateway: RealtimeGateway;

  beforeEach(async () => {
    const moduleRef = await Test.createTestingModule({
      providers: [RealtimeGateway],
    }).compile();

    gateway = moduleRef.get(RealtimeGateway);
  });

  it('responds to ping with pong status ok', () => {
    const result = gateway.handlePing();
    expect(result.event).toBe('pong');
    expect(result.data.status).toBe('ok');
    expect(typeof result.data.ts).toBe('string');
  });
});
