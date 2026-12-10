import {
  Body,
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
  ApiTags,
} from '@nestjs/swagger';
import {
  CurrentUser,
  RequireRoles,
  type CurrentPrincipal,
} from '../auth/authorization.js';
import {
  ApplicationQueryDto,
  CreateApplicationDto,
} from './application.dto.js';
import { ApplicationService } from './application.service.js';

const uuid = { type: 'string' as const, format: 'uuid' };
const applicationSchema = {
  type: 'object' as const,
  required: [
    'id',
    'jobId',
    'status',
    'coverLetter',
    'submittedAt',
    'updatedAt',
    'job',
    'cv',
  ],
  properties: {
    id: uuid,
    jobId: uuid,
    status: { type: 'string' as const },
    coverLetter: { type: 'string' as const, nullable: true },
    submittedAt: { type: 'string' as const, format: 'date-time' },
    updatedAt: { type: 'string' as const, format: 'date-time' },
    job: {
      type: 'object' as const,
      required: ['id', 'title', 'company'],
      properties: {
        id: uuid,
        title: { type: 'string' as const },
        company: {
          type: 'object' as const,
          required: ['id', 'displayName'],
          properties: { id: uuid, displayName: { type: 'string' as const } },
        },
      },
    },
    cv: {
      type: 'object' as const,
      nullable: true,
      required: ['id', 'name', 'size', 'mimeType'],
      properties: {
        id: uuid,
        name: { type: 'string' as const },
        size: { type: 'integer' as const },
        mimeType: { type: 'string' as const },
      },
    },
  },
};

@ApiTags('student-applications')
@Controller('students/me/applications')
@RequireRoles('STUDENT')
export class ApplicationController {
  constructor(private readonly applications: ApplicationService) {}
  @Post()
  @ApiOperation({
    summary: 'Submit an application',
    description:
      'Applies to an available job using an owned CV or the student’s default CV and records the initial status.',
  })
  @ApiCreatedResponse({
    description: 'Submitted application.',
    schema: applicationSchema,
  })
  @ApiNotFoundResponse({
    description: 'Student profile, job or CV unavailable.',
  })
  @ApiConflictResponse({ description: 'Already applied to this job.' })
  create(
    @CurrentUser() user: CurrentPrincipal,
    @Body() dto: CreateApplicationDto,
  ) {
    return this.applications.create(user.id, dto);
  }
  @Get()
  @ApiOperation({
    summary: 'List applications',
    description:
      'Returns a paginated list of applications belonging to the authenticated student.',
  })
  @ApiOkResponse({
    description: 'Student application page.',
    schema: {
      type: 'object',
      required: ['data', 'total', 'page', 'limit', 'totalPages'],
      properties: {
        data: { type: 'array', items: applicationSchema },
        total: { type: 'integer' },
        page: { type: 'integer' },
        limit: { type: 'integer' },
        totalPages: { type: 'integer' },
      },
    },
  })
  @ApiNotFoundResponse({ description: 'Student profile unavailable.' })
  list(
    @CurrentUser() user: CurrentPrincipal,
    @Query() query: ApplicationQueryDto,
  ) {
    return this.applications.list(user.id, query);
  }
  @Get(':id')
  @ApiOperation({
    summary: 'Get application',
    description: 'Returns an application owned by the authenticated student.',
  })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiOkResponse({
    description: 'Application details.',
    schema: applicationSchema,
  })
  @ApiNotFoundResponse({
    description: 'Student profile or application unavailable.',
  })
  detail(
    @CurrentUser() user: CurrentPrincipal,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.applications.detail(user.id, id);
  }
  @Get(':id/history')
  @ApiOperation({
    summary: 'Get application status history',
    description:
      'Returns status events for an application owned by the authenticated student.',
  })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiOkResponse({
    description: 'Application status events.',
    schema: {
      type: 'array',
      items: {
        type: 'object',
        required: ['id', 'status', 'createdAt'],
        properties: {
          id: uuid,
          status: { type: 'string' },
          createdAt: { type: 'string', format: 'date-time' },
        },
      },
    },
  })
  @ApiNotFoundResponse({
    description: 'Student profile or application unavailable.',
  })
  history(
    @CurrentUser() user: CurrentPrincipal,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.applications.history(user.id, id);
  }
  @Post(':id/withdraw')
  @ApiOperation({
    summary: 'Withdraw an application',
    description:
      'Withdraws an eligible application owned by the authenticated student and notifies the employer.',
  })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiCreatedResponse({
    description: 'Withdrawn application.',
    schema: applicationSchema,
  })
  @ApiNotFoundResponse({
    description: 'Student profile or application unavailable.',
  })
  @ApiConflictResponse({
    description: 'Application cannot be withdrawn in its current state.',
  })
  withdraw(
    @CurrentUser() user: CurrentPrincipal,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.applications.withdraw(user.id, id);
  }
}
