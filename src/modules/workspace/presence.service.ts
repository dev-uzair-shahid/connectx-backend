import { Injectable } from '@nestjs/common';
import type {
  PresenceListResponseDto,
  PresenceUpsertDto,
  PresenceUserDto,
} from './dto/presence.dto';

const MAX_PRESENCE_ENTRIES = 500;

@Injectable()
export class PresenceService {
  private readonly users = new Map<string, PresenceUserDto>();

  list(): PresenceListResponseDto {
    return { users: Array.from(this.users.values()) };
  }

  upsert(dto: PresenceUpsertDto): PresenceUserDto {
    const userId = dto.userId.trim();
    if (!this.users.has(userId) && this.users.size >= MAX_PRESENCE_ENTRIES) {
      const oldestKey = this.users.keys().next().value;
      if (oldestKey !== undefined) {
        this.users.delete(oldestKey);
      }
    }

    const record: PresenceUserDto = {
      userId,
      displayName: dto.displayName.trim(),
      status: dto.status,
      updatedAt: new Date().toISOString(),
    };
    this.users.delete(userId);
    this.users.set(userId, record);
    return record;
  }
}
