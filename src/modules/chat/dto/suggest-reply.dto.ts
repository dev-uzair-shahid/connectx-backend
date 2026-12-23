import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsIn,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
  ValidateNested,
} from 'class-validator';

export const CHAT_TONES = ['concise', 'friendly', 'professional'] as const;
export type ChatTone = (typeof CHAT_TONES)[number];

const trimString = ({ value }: { value: unknown }): unknown =>
  typeof value === 'string' ? value.trim() : value;

export class SuggestMessageInputDto {
  @ApiProperty({ example: 'Alice', minLength: 1, maxLength: 80 })
  @IsString()
  @Transform(trimString)
  @MinLength(1)
  @MaxLength(80)
  sender!: string;

  @ApiProperty({ example: 'Can we check latency metrics before release?', minLength: 1, maxLength: 2000 })
  @IsString()
  @Transform(trimString)
  @MinLength(1)
  @MaxLength(2000)
  text!: string;
}

export class SuggestReplyDto {
  @ApiPropertyOptional({ enum: CHAT_TONES, default: 'concise' })
  @IsOptional()
  @IsIn(CHAT_TONES)
  tone?: ChatTone;

  @ApiPropertyOptional({ type: [SuggestMessageInputDto] })
  @IsOptional()
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(50)
  @ValidateNested({ each: true })
  @Type(() => SuggestMessageInputDto)
  messages?: SuggestMessageInputDto[];
}

export class SuggestReplyResponseDto {
  @ApiProperty({ type: [String] })
  suggestions!: string[];

  @ApiProperty()
  summary!: string;

  @ApiProperty({ example: 'fake-model' })
  model!: string;

  @ApiProperty({ example: 'chat_suggest@v1' })
  promptVersion!: string;
}
