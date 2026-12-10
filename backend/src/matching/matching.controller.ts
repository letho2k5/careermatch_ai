import {
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
} from '@nestjs/common';
import {
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import {
  CurrentUser,
  RequireRoles,
  type CurrentPrincipal,
} from '../auth/authorization.js';
import { MatchingQueryDto } from './matching.dto.js';
import { MatchingService } from './matching.service.js';

const uuid = { type: 'string' as const, format: 'uuid' };
const nullableString = { type: 'string' as const, nullable: true };
const nullableScore = { type: 'number' as const, nullable: true };
const skill = {
  type: 'object' as const,
  required: ['id', 'name', 'required', 'importance', 'declaredProficiency'],
  properties: {
    id: uuid,
    name: { type: 'string' as const },
    required: { type: 'boolean' as const },
    importance: { type: 'integer' as const },
    declaredProficiency: nullableString,
  },
};
const matchSchema = {
  type: 'object' as const,
  required: [
    'jobId',
    'jobTitle',
    'company',
    'location',
    'workMode',
    'employmentType',
    'matchingScore',
    'skillScore',
    'interestScore',
    'assessmentScore',
    'qualificationScore',
    'preferenceScore',
    'matchedSkills',
    'missingSkills',
    'insufficientSkills',
    'matchingReasons',
    'dataCoverage',
    'algorithmVersion',
    'calculatedAt',
  ],
  properties: {
    jobId: uuid,
    jobTitle: { type: 'string' as const },
    company: {
      type: 'object' as const,
      required: ['id', 'displayName', 'logoUrl'],
      properties: {
        id: uuid,
        displayName: { type: 'string' as const },
        logoUrl: nullableString,
      },
    },
    location: nullableString,
    workMode: { type: 'string' as const },
    employmentType: { type: 'string' as const },
    matchingScore: nullableScore,
    skillScore: nullableScore,
    interestScore: nullableScore,
    assessmentScore: nullableScore,
    qualificationScore: { ...nullableScore, enum: [null] },
    preferenceScore: { ...nullableScore, enum: [null] },
    matchedSkills: { type: 'array' as const, items: skill },
    missingSkills: { type: 'array' as const, items: skill },
    insufficientSkills: {
      type: 'array' as const,
      items: {},
      nullable: true,
      enum: [null],
    },
    matchingReasons: {
      type: 'array' as const,
      items: { type: 'string' as const },
    },
    dataCoverage: {
      type: 'object' as const,
      required: ['availableWeight', 'totalWeight', 'missingFactors', 'limited'],
      properties: {
        availableWeight: { type: 'integer' as const },
        totalWeight: { type: 'integer' as const },
        missingFactors: {
          type: 'array' as const,
          items: { type: 'string' as const },
        },
        limited: { type: 'boolean' as const },
      },
    },
    algorithmVersion: { type: 'string' as const },
    calculatedAt: { type: 'string' as const, format: 'date-time' },
  },
};

@ApiTags('job-matching')
@Controller('students/me/job-matches')
@RequireRoles('STUDENT')
export class MatchingController {
  constructor(private readonly matching: MatchingService) {}
  @Get()
  @ApiOperation({
    summary: 'List matching jobs',
    description:
      'Ranks up to 200 eligible jobs using currently available student skills, interests and assessment data; unavailable factors are not scored.',
  })
  @ApiOkResponse({
    description: 'Paginated live job matches.',
    schema: {
      type: 'object',
      required: [
        'data',
        'page',
        'limit',
        'total',
        'totalEligible',
        'candidateLimit',
        'truncated',
      ],
      properties: {
        data: { type: 'array', items: matchSchema },
        page: { type: 'integer' },
        limit: { type: 'integer' },
        total: { type: 'integer' },
        totalEligible: { type: 'integer' },
        candidateLimit: { type: 'integer' },
        truncated: { type: 'boolean' },
      },
    },
  })
  @ApiNotFoundResponse({ description: 'Student profile unavailable.' })
  list(@CurrentUser() user: CurrentPrincipal, @Query() q: MatchingQueryDto) {
    return this.matching.list(user.id, q);
  }
  @Post('recalculate')
  @ApiOperation({
    summary: 'Recalculate job matches',
    description:
      'Recalculates eligible matches for the authenticated student and stores matches with available scores; requests are subject to a cooldown.',
  })
  @ApiCreatedResponse({
    description: 'Recalculation summary.',
    schema: {
      type: 'object',
      required: [
        'calculatedAt',
        'considered',
        'stored',
        'totalEligible',
        'candidateLimit',
        'truncated',
      ],
      properties: {
        calculatedAt: { type: 'string', format: 'date-time' },
        considered: { type: 'integer' },
        stored: { type: 'integer' },
        totalEligible: { type: 'integer' },
        candidateLimit: { type: 'integer' },
        truncated: { type: 'boolean' },
      },
    },
  })
  @ApiNotFoundResponse({ description: 'Student profile unavailable.' })
  @ApiConflictResponse({ description: 'A recalculation is already running.' })
  @ApiResponse({
    status: 429,
    description: 'Recalculation cooldown has not elapsed.',
  })
  recalculate(@CurrentUser() user: CurrentPrincipal) {
    return this.matching.recalculate(user.id);
  }
  @Get(':jobId')
  @ApiOperation({
    summary: 'Get job match explanation',
    description:
      'Calculates a live match breakdown for a visible job using the authenticated student’s current data.',
  })
  @ApiParam({ name: 'jobId', format: 'uuid' })
  @ApiOkResponse({
    description: 'Live job match breakdown.',
    schema: matchSchema,
  })
  @ApiNotFoundResponse({ description: 'Student profile or job unavailable.' })
  detail(
    @CurrentUser() user: CurrentPrincipal,
    @Param('jobId', ParseUUIDPipe) id: string,
  ) {
    return this.matching.detail(user.id, id);
  }
}
