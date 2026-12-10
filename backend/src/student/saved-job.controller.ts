import {
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
} from '@nestjs/common';
import {
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
} from '@nestjs/swagger';
import {
  CurrentUser,
  RequireRoles,
  type CurrentPrincipal,
} from '../auth/authorization.js';
import { SavedJobQueryDto } from './saved-job.dto.js';
import { SavedJobService } from './saved-job.service.js';

const savedSchema = {
  type: 'object' as const,
  required: ['saved'],
  properties: { saved: { type: 'boolean' as const } },
};

@ApiTags('saved-jobs')
@Controller('students/me/saved-jobs')
@RequireRoles('STUDENT')
export class SavedJobController {
  constructor(private readonly saved: SavedJobService) {}
  @Get()
  @ApiOperation({
    summary: 'List saved jobs',
    description:
      'Returns a paginated list of the authenticated student’s saved jobs, including availability and public job details when available.',
  })
  @ApiOkResponse({
    description: 'Saved job page.',
    schema: {
      type: 'object',
      required: ['data', 'total', 'page', 'limit', 'totalPages'],
      properties: {
        data: {
          type: 'array',
          items: {
            type: 'object',
            required: ['jobId', 'savedAt', 'available', 'job'],
            properties: {
              jobId: { type: 'string', format: 'uuid' },
              savedAt: { type: 'string', format: 'date-time' },
              available: { type: 'boolean' },
              job: {
                type: 'object',
                nullable: true,
                required: [
                  'id',
                  'title',
                  'location',
                  'employmentType',
                  'workMode',
                  'salaryMin',
                  'salaryMax',
                  'salaryCurrency',
                  'expiresAt',
                  'company',
                ],
                properties: {
                  id: { type: 'string', format: 'uuid' },
                  title: { type: 'string' },
                  location: { type: 'string', nullable: true },
                  employmentType: { type: 'string' },
                  workMode: { type: 'string' },
                  salaryMin: {
                    type: 'string',
                    nullable: true,
                    description: 'Prisma Decimal serialized as a string.',
                  },
                  salaryMax: {
                    type: 'string',
                    nullable: true,
                    description: 'Prisma Decimal serialized as a string.',
                  },
                  salaryCurrency: { type: 'string' },
                  expiresAt: {
                    type: 'string',
                    format: 'date-time',
                    nullable: true,
                  },
                  company: {
                    type: 'object',
                    required: ['id', 'displayName', 'logoUrl'],
                    properties: {
                      id: { type: 'string', format: 'uuid' },
                      displayName: { type: 'string' },
                      logoUrl: { type: 'string', nullable: true },
                    },
                  },
                },
              },
            },
          },
        },
        total: { type: 'integer' },
        page: { type: 'integer' },
        limit: { type: 'integer' },
        totalPages: { type: 'integer' },
      },
    },
  })
  list(@CurrentUser() user: CurrentPrincipal, @Query() q: SavedJobQueryDto) {
    return this.saved.list(user.id, q);
  }
  @Post(':jobId')
  @ApiOperation({
    summary: 'Save a job',
    description:
      'Adds an available job to the authenticated student’s saved jobs; repeated saves are idempotent.',
  })
  @ApiParam({ name: 'jobId', format: 'uuid' })
  @ApiOkResponse({ description: 'Job saved.', schema: savedSchema })
  @HttpCode(200)
  save(
    @CurrentUser() user: CurrentPrincipal,
    @Param('jobId', ParseUUIDPipe) id: string,
  ) {
    return this.saved.save(user.id, id);
  }
  @Delete(':jobId')
  @ApiOperation({
    summary: 'Remove a saved job',
    description:
      'Removes a job from the authenticated student’s saved jobs; repeated removals are idempotent.',
  })
  @ApiParam({ name: 'jobId', format: 'uuid' })
  @ApiOkResponse({ description: 'Job removed.', schema: savedSchema })
  @HttpCode(200)
  remove(
    @CurrentUser() user: CurrentPrincipal,
    @Param('jobId', ParseUUIDPipe) id: string,
  ) {
    return this.saved.remove(user.id, id);
  }
  @Get(':jobId/status')
  @ApiOperation({
    summary: 'Get saved-job status',
    description:
      'Checks whether the authenticated student has saved the specified job.',
  })
  @ApiParam({ name: 'jobId', format: 'uuid' })
  @ApiOkResponse({ description: 'Current saved status.', schema: savedSchema })
  status(
    @CurrentUser() user: CurrentPrincipal,
    @Param('jobId', ParseUUIDPipe) id: string,
  ) {
    return this.saved.status(user.id, id);
  }
}
