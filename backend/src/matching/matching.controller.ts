import {
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import {
  CurrentUser,
  RequireRoles,
  type CurrentPrincipal,
} from '../auth/authorization.js';
import { MatchingQueryDto } from './matching.dto.js';
import { MatchingService } from './matching.service.js';

@ApiTags('job-matching')
@Controller('students/me/job-matches')
@RequireRoles('STUDENT')
export class MatchingController {
  constructor(private readonly matching: MatchingService) {}
  @Get() list(
    @CurrentUser() user: CurrentPrincipal,
    @Query() q: MatchingQueryDto,
  ) {
    return this.matching.list(user.id, q);
  }
  @Post('recalculate') recalculate(@CurrentUser() user: CurrentPrincipal) {
    return this.matching.recalculate(user.id);
  }
  @Get(':jobId') detail(
    @CurrentUser() user: CurrentPrincipal,
    @Param('jobId', ParseUUIDPipe) id: string,
  ) {
    return this.matching.detail(user.id, id);
  }
}
