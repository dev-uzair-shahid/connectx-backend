import { Body, Controller, Get, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { ApiOkResponse, ApiTags } from '@nestjs/swagger';
import {
  PresenceListResponseDto,
  PresenceUpsertDto,
  PresenceUserDto,
} from './dto/presence.dto';
import { PresenceService } from './presence.service';

@ApiTags('presence')
@Controller('presence')
export class PresenceController {
  constructor(private readonly presenceService: PresenceService) {}

  @Get()
  @ApiOkResponse({ type: PresenceListResponseDto })
  list(): PresenceListResponseDto {
    return this.presenceService.list();
  }

  @Post()
  @HttpCode(HttpStatus.OK)
  @ApiOkResponse({ type: PresenceUserDto })
  upsert(@Body() dto: PresenceUpsertDto): PresenceUserDto {
    return this.presenceService.upsert(dto);
  }
}
