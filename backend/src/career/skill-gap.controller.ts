import { Controller, Get, Param, ParseUUIDPipe } from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import {
  CurrentUser,
  RequireRoles,
  type CurrentPrincipal,
} from '../auth/authorization.js';
import { SkillGapService } from './skill-gap.service.js';

@ApiTags('student-skill-gap')
@Controller('students/me/skill-gap')
@RequireRoles('STUDENT')
export class SkillGapController {
  constructor(private readonly gap: SkillGapService) {}
  @Get('summary')
  @ApiOperation({
    summary:
      'Summarize skill gaps for the current student’s active career goals',
  })
  @ApiResponse({
    status: 200,
    description:
      'Bounded goal summaries; no official occupational standard is implied.',
  })
  summary(@CurrentUser() user: CurrentPrincipal) {
    return this.gap.summary(user.id);
  }
  @ApiOperation({ summary: 'Compare declared skills with a visible job' })
  @Get('jobs/:jobId')
  job(
    @CurrentUser() user: CurrentPrincipal,
    @Param('jobId', ParseUUIDPipe) id: string,
  ) {
    return this.gap.job(user.id, id);
  }
  @ApiOperation({
    summary: 'Compare declared skills with eligible jobs in the goal category',
  })
  @Get('career-goals/:goalId')
  goal(
    @CurrentUser() user: CurrentPrincipal,
    @Param('goalId', ParseUUIDPipe) id: string,
  ) {
    return this.gap.goal(user.id, id);
  }
}
