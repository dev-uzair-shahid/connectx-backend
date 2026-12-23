import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsString, MaxLength, MinLength } from 'class-validator';

const trimString = ({ value }: { value: unknown }): unknown =>
  typeof value === 'string' ? value.trim() : value;

export class SendMessageDto {
  @ApiProperty({ example: 'Alice', minLength: 1, maxLength: 80 })
  @IsString()
  @Transform(trimString)
  @MinLength(1)
  @MaxLength(80)
  sender!: string;

  @ApiProperty({ example: 'Deploying the latest build to staging now.', minLength: 1, maxLength: 2000 })
  @IsString()
  @Transform(trimString)
  @MinLength(1)
  @MaxLength(2000)
  text!: string;
}

export class ChatMessageDto {
  @ApiProperty({ example: '2b5b2a2d-5e5b-4a38-8d2e-9a4b7d65e3b0' })
  id!: string;

  @ApiProperty({ example: 'general' })
  roomId!: string;

  @ApiProperty({ example: 'Alice' })
  sender!: string;

  @ApiProperty({ example: 'Deploying the latest build to staging now.' })
  text!: string;

  @ApiProperty({ example: '2026-12-23T13:30:00.000Z' })
  createdAt!: string;
}
