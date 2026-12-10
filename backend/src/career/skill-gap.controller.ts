import { Controller, Get, Param, ParseUUIDPipe } from '@nestjs/common';
import {
  ApiNotFoundResponse,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import {
  CurrentUser,
  RequireRoles,
  type CurrentPrincipal,
} from '../auth/authorization.js';
import { SkillGapService } from './skill-gap.service.js';

const skillSchema = {
  type: 'object' as const,
  required: ['id', 'name', 'required', 'importance', 'declaredProficiency'],
  properties: {
    id: { type: 'string' as const, format: 'uuid' },
    name: { type: 'string' as const },
    required: { type: 'boolean' as const },
    importance: { type: 'integer' as const },
    declaredProficiency: { type: 'string' as const, nullable: true },
  },
};
const comparisonSchema = {
  type: 'object' as const,
  required: [
    'targetType',
    'targetId',
    'targetTitle',
    'totalRequiredSkills',
    'matchedSkills',
    'missingSkills',
    'insufficientSkills',
    'skillCoverage',
    'weightedSkillScore',
    'prioritySkills',
    'recommendations',
    'dataCoverage',
    'algorithmVersion',
    'calculatedAt',
  ],
  properties: {
    targetType: { type: 'string' as const, enum: ['job', 'career_goal'] },
    targetId: { type: 'string' as const, format: 'uuid' },
    targetTitle: { type: 'string' as const },
    totalRequiredSkills: { type: 'integer' as const },
    matchedSkills: { type: 'array' as const, items: skillSchema },
    missingSkills: { type: 'array' as const, items: skillSchema },
    insufficientSkills: {
      type: 'array' as const,
      items: {},
      nullable: true,
      enum: [null],
      description:
        'Always null: required proficiency levels are not available.',
    },
    skillCoverage: { type: 'number' as const, nullable: true },
    weightedSkillScore: { type: 'number' as const, nullable: true },
    prioritySkills: { type: 'array' as const, items: skillSchema },
    recommendations: {
      type: 'array' as const,
      items: {
        type: 'object' as const,
        required: ['skillId', 'reason'],
        properties: {
          skillId: { type: 'string' as const, format: 'uuid' },
          reason: { type: 'string' as const },
        },
      },
    },
    dataCoverage: {
      type: 'object' as const,
      required: [
        'source',
        'jobCount',
        'truncated',
        'studentSkillsDeclared',
        'requirementsAvailable',
        'requiredProficiencyAvailable',
      ],
      properties: {
        source: { type: 'string' as const },
        jobCount: { type: 'integer' as const },
        totalEligibleJobs: { type: 'integer' as const },
        truncated: { type: 'boolean' as const },
        studentSkillsDeclared: { type: 'boolean' as const },
        requirementsAvailable: { type: 'boolean' as const },
        requiredProficiencyAvailable: { type: 'boolean' as const },
      },
    },
    algorithmVersion: { type: 'string' as const, enum: ['skill-gap-v1'] },
    calculatedAt: { type: 'string' as const, format: 'date-time' },
  },
};

@ApiTags('student-skill-gap')
@Controller('students/me/skill-gap')
@RequireRoles('STUDENT')
export class SkillGapController {
  constructor(private readonly gap: SkillGapService) {}
  @Get('summary')
  @ApiOperation({
    summary:
      'Summarize skill gaps for the current student’s active career goals',
    description:
      'Returns comparisons for up to ten active goals owned by the authenticated student, using eligible published jobs rather than an official occupational standard.',
  })
  @ApiResponse({
    status: 200,
    description:
      'Bounded goal summaries; no official occupational standard is implied.',
    schema: {
      type: 'object',
      required: ['data', 'goalLimit', 'truncated'],
      properties: {
        data: { type: 'array', items: comparisonSchema },
        goalLimit: { type: 'integer', enum: [10] },
        truncated: { type: 'boolean' },
      },
    },
  })
  @ApiNotFoundResponse({ description: 'Student profile unavailable.' })
  summary(@CurrentUser() user: CurrentPrincipal) {
    return this.gap.summary(user.id);
  }
  @ApiOperation({
    summary: 'Compare declared skills with a visible job',
    description:
      'Compares the authenticated student’s declared skills with the requirements of an eligible published job.',
  })
  @ApiResponse({
    status: 200,
    description: 'Job skill comparison.',
    schema: comparisonSchema,
  })
  @ApiNotFoundResponse({ description: 'Student profile or job unavailable.' })
  @Get('jobs/:jobId')
  job(
    @CurrentUser() user: CurrentPrincipal,
    @Param('jobId', ParseUUIDPipe) id: string,
  ) {
    return this.gap.job(user.id, id);
  }
  @ApiOperation({
    summary: 'Compare declared skills with eligible jobs in the goal category',
    description:
      'Compares declared skills with requirements aggregated from eligible published jobs in a goal owned by the authenticated student.',
  })
  @ApiResponse({
    status: 200,
    description: 'Career goal skill comparison.',
    schema: comparisonSchema,
  })
  @ApiNotFoundResponse({
    description: 'Student profile or owned career goal unavailable.',
  })
  @Get('career-goals/:goalId')
  goal(
    @CurrentUser() user: CurrentPrincipal,
    @Param('goalId', ParseUUIDPipe) id: string,
  ) {
    return this.gap.goal(user.id, id);
  }
}
