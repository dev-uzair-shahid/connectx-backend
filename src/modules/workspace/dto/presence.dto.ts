import { ApiProperty } from '@nestjs/swagger';
import { IsIn, IsNotEmpty, IsString, MaxLength } from 'class-validator';

export const PRESENCE_STATUSES = ['online', 'away', 'offline'] as const;
export type PresenceStatus = (typeof PRESENCE_STATUSES)[number];

export class PresenceUpsertDto {
  @ApiProperty({ example: 'user-1' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(64)
  userId!: string;

  @ApiProperty({ example: 'Uzair Shahid' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(80)
  displayName!: string;

  @ApiProperty({ enum: PRESENCE_STATUSES, example: 'online' })
  @IsIn(PRESENCE_STATUSES)
  status!: PresenceStatus;
}

export class PresenceUserDto {
  @ApiProperty({ example: 'user-1' })
  userId!: string;

  @ApiProperty({ example: 'Uzair Shahid' })
  displayName!: string;

  @ApiProperty({ enum: PRESENCE_STATUSES, example: 'online' })
  status!: PresenceStatus;

  @ApiProperty({ example: '2026-12-28T05:30:00.000Z' })
  updatedAt!: string;
}

export class PresenceListResponseDto {
  @ApiProperty({ type: [PresenceUserDto] })
  users!: PresenceUserDto[];
}
