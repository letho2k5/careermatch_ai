import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Query,
  Res,
  StreamableFile,
} from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiConflictResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
} from '@nestjs/swagger';
import type { Response } from 'express';
import {
  CurrentUser,
  RequireRoles,
  type CurrentPrincipal,
} from '../auth/authorization.js';
import { ApplicationQueryDto } from '../student/application.dto.js';
import { UpdateCandidateStatusDto } from './candidate.dto.js';
import { CandidateService } from './candidate.service.js';

const uuid = { type: 'string' as const, format: 'uuid' };
const date = { type: 'string' as const, format: 'date-time' };
const nullableString = { type: 'string' as const, nullable: true };
const candidateSchema = {
  type: 'object' as const,
  required: [
    'id',
    'jobId',
    'status',
    'submittedAt',
    'coverLetter',
    'job',
    'cv',
    'studentProfile',
  ],
  properties: {
    id: uuid,
    jobId: uuid,
    status: { type: 'string' as const },
    submittedAt: date,
    coverLetter: nullableString,
    job: {
      type: 'object' as const,
      required: ['id', 'title'],
      properties: { id: uuid, title: { type: 'string' as const } },
    },
    cv: {
      type: 'object' as const,
      nullable: true,
      required: ['id', 'name', 'mimeType', 'size'],
      properties: {
        id: uuid,
        name: { type: 'string' as const },
        mimeType: { type: 'string' as const },
        size: { type: 'integer' as const },
      },
    },
    studentProfile: {
      type: 'object' as const,
      required: [
        'id',
        'university',
        'major',
        'graduationYear',
        'experience',
        'bio',
        'location',
        'portfolioUrl',
        'user',
        'skills',
      ],
      properties: {
        id: uuid,
        university: nullableString,
        major: nullableString,
        graduationYear: { type: 'integer' as const, nullable: true },
        experience: nullableString,
        bio: nullableString,
        location: nullableString,
        portfolioUrl: nullableString,
        user: {
          type: 'object' as const,
          required: ['firstName', 'lastName'],
          properties: { firstName: nullableString, lastName: nullableString },
        },
        skills: {
          type: 'array' as const,
          items: {
            type: 'object' as const,
            required: ['proficiency', 'yearsExperience', 'skill'],
            properties: {
              proficiency: { type: 'string' as const },
              yearsExperience: {
                ...nullableString,
                description: 'Prisma Decimal serialized as a string.',
              },
              skill: {
                type: 'object' as const,
                required: ['id', 'name'],
                properties: { id: uuid, name: { type: 'string' as const } },
              },
            },
          },
        },
      },
    },
  },
};
const pageSchema = {
  type: 'object' as const,
  required: ['data', 'total', 'page', 'limit', 'totalPages'],
  properties: {
    data: { type: 'array' as const, items: candidateSchema },
    total: { type: 'integer' as const },
    page: { type: 'integer' as const },
    limit: { type: 'integer' as const },
    totalPages: { type: 'integer' as const },
  },
};

@ApiTags('employer-applications')
@Controller('employers/me')
@RequireRoles('EMPLOYER')
export class CandidateController {
  constructor(private readonly candidates: CandidateService) {}
  @Get('applications')
  @ApiOperation({
    summary: 'List candidates',
    description:
      'Returns a paginated list of applications to jobs created by the authenticated employer.',
  })
  @ApiOkResponse({ description: 'Candidate page.', schema: pageSchema })
  @ApiNotFoundResponse({ description: 'Employer profile unavailable.' })
  list(@CurrentUser() u: CurrentPrincipal, @Query() q: ApplicationQueryDto) {
    return this.candidates.list(u.id, q);
  }
  @Get('jobs/:jobId/applications')
  @ApiOperation({
    summary: 'List job candidates',
    description:
      'Returns a paginated list of applications to a job owned by the authenticated employer.',
  })
  @ApiParam({ name: 'jobId', format: 'uuid' })
  @ApiOkResponse({ description: 'Candidate page.', schema: pageSchema })
  @ApiNotFoundResponse({ description: 'Employer profile or job unavailable.' })
  jobList(
    @CurrentUser() u: CurrentPrincipal,
    @Param('jobId', ParseUUIDPipe) id: string,
    @Query() q: ApplicationQueryDto,
  ) {
    return this.candidates.list(u.id, q, id);
  }
  @Get('applications/:id')
  @ApiOperation({
    summary: 'Get candidate application',
    description:
      'Returns a candidate application associated with a job owned by the authenticated employer.',
  })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiOkResponse({
    description: 'Candidate application.',
    schema: candidateSchema,
  })
  @ApiNotFoundResponse({
    description: 'Employer profile or application unavailable.',
  })
  detail(
    @CurrentUser() u: CurrentPrincipal,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.candidates.detail(u.id, id);
  }
  @Get('applications/:id/history')
  @ApiOperation({
    summary: 'Get candidate status history',
    description:
      'Returns status events for an application to a job owned by the authenticated employer.',
  })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiOkResponse({
    description: 'Application status events.',
    schema: {
      type: 'array',
      items: {
        type: 'object',
        required: [
          'id',
          'previousStatus',
          'status',
          'actorUserId',
          'note',
          'createdAt',
        ],
        properties: {
          id: uuid,
          previousStatus: nullableString,
          status: { type: 'string' },
          actorUserId: { ...uuid, nullable: true },
          note: nullableString,
          createdAt: date,
        },
      },
    },
  })
  @ApiNotFoundResponse({
    description: 'Employer profile or application unavailable.',
  })
  history(
    @CurrentUser() u: CurrentPrincipal,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.candidates.history(u.id, id);
  }
  @Patch('applications/:id/status')
  @ApiOperation({
    summary: 'Update candidate status',
    description:
      'Applies an allowed status transition to an application for an owned job and notifies the student.',
  })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiOkResponse({
    description: 'Updated candidate application.',
    schema: candidateSchema,
  })
  @ApiBadRequestResponse({ description: 'A reason is required for rejection.' })
  @ApiNotFoundResponse({
    description: 'Employer profile or application unavailable.',
  })
  @ApiConflictResponse({ description: 'Invalid application transition.' })
  status(
    @CurrentUser() u: CurrentPrincipal,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateCandidateStatusDto,
  ) {
    return this.candidates.status(u.id, id, dto);
  }
  @Get('applications/:id/cv/download')
  @ApiOperation({
    summary: 'Download candidate CV',
    description:
      'Downloads the application CV when the application belongs to a job owned by the authenticated employer.',
  })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiOkResponse({
    description: 'Original PDF or DOCX file.',
    content: {
      'application/pdf': { schema: { type: 'string', format: 'binary' } },
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document':
        { schema: { type: 'string', format: 'binary' } },
    },
  })
  @ApiNotFoundResponse({ description: 'Employer profile or CV unavailable.' })
  async download(
    @CurrentUser() u: CurrentPrincipal,
    @Param('id', ParseUUIDPipe) id: string,
    @Res({ passthrough: true }) res: Response,
  ) {
    const cv = await this.candidates.download(u.id, id);
    res.setHeader('Content-Type', cv.mimeType);
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="cv"; filename*=UTF-8''${encodeURIComponent(cv.name)}`,
    );
    res.setHeader('X-Content-Type-Options', 'nosniff');
    return new StreamableFile(cv.data);
  }
}
