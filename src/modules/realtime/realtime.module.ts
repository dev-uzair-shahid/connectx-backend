import { Module } from '@nestjs/common';
import { WorkspaceModule } from '../workspace/workspace.module';
import { RealtimeGateway } from './realtime.gateway';

@Module({
  imports: [WorkspaceModule],
  providers: [RealtimeGateway],
  exports: [RealtimeGateway],
})
export class RealtimeModule {}
