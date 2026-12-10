import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
} from '@nestjs/common';
import {
  ApiBadRequestResponse,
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
import { AdminDecisionDto } from './admin-users.dto.js';
import { AdminJobsService } from './admin-jobs.service.js';

const moderatedJobSchema = {
  type: 'object' as const,
  required: ['id', 'status', 'publishedAt', 'updatedAt'],
  properties: {
    id: { type: 'string' as const, format: 'uuid' },
    status: { type: 'string' as const },
    publishedAt: {
      type: 'string' as const,
      format: 'date-time',
      nullable: true,
    },
    updatedAt: { type: 'string' as const, format: 'date-time' },
  },
};

@ApiTags('admin-jobs')
@Controller('admin/jobs')
@RequireRoles('ADMIN')
export class AdminJobsController {
  constructor(private readonly jobs: AdminJobsService) {}
  @Get('pending')
  @ApiOperation({
    summary: 'List jobs pending review',
    description:
      'Returns up to 100 jobs awaiting admin review in creation order.',
  })
  @ApiOkResponse({
    description: 'Pending jobs.',
    schema: {
      type: 'array',
      items: {
        type: 'object',
        required: ['id', 'title', 'status', 'company', 'createdAt'],
        properties: {
          id: { type: 'string', format: 'uuid' },
          title: { type: 'string' },
          status: { type: 'string' },
          createdAt: { type: 'string', format: 'date-time' },
          company: {
            type: 'object',
            required: ['id', 'displayName', 'verificationStatus'],
            properties: {
              id: { type: 'string', format: 'uuid' },
              displayName: { type: 'string' },
              verificationStatus: { type: 'string' },
            },
          },
        },
      },
    },
  })
  list() {
    return this.jobs.list();
  }
  @Post(':id/approve')
  @ApiOperation({
    summary: 'Approve a job',
    description:
      'Publishes a pending job after verifying the employer, company and deadline; records an audit event and notification.',
  })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiCreatedResponse({
    description: 'Updated job moderation status.',
    schema: moderatedJobSchema,
  })
  @ApiNotFoundResponse({ description: 'Job unavailable.' })
  @ApiBadRequestResponse({
    description: 'Reason is missing or job is incomplete.',
  })
  @ApiConflictResponse({
    description:
      'Invalid transition or employer, company or deadline is ineligible.',
  })
  approve(
    @CurrentUser() actor: CurrentPrincipal,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: AdminDecisionDto,
  ) {
    return this.jobs.decide(actor.id, id, 'approve', dto);
  }
  @Post(':id/reject')
  @ApiOperation({
    summary: 'Reject a job',
    description:
      'Rejects a pending job, records an audit event and notifies its employer.',
  })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiCreatedResponse({
    description: 'Updated job moderation status.',
    schema: moderatedJobSchema,
  })
  @ApiNotFoundResponse({ description: 'Job unavailable.' })
  @ApiBadRequestResponse({ description: 'Reason is required.' })
  @ApiConflictResponse({ description: 'Invalid job transition.' })
  reject(
    @CurrentUser() actor: CurrentPrincipal,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: AdminDecisionDto,
  ) {
    return this.jobs.decide(actor.id, id, 'reject', dto);
  }
  @Post(':id/unpublish')
  @ApiOperation({
    summary: 'Unpublish a job',
    description:
      'Closes a published or paused job, records an audit event and notifies its employer.',
  })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiCreatedResponse({
    description: 'Updated job moderation status.',
    schema: moderatedJobSchema,
  })
  @ApiNotFoundResponse({ description: 'Job unavailable.' })
  @ApiBadRequestResponse({ description: 'Reason is required.' })
  @ApiConflictResponse({ description: 'Invalid job transition.' })
  unpublish(
    @CurrentUser() actor: CurrentPrincipal,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: AdminDecisionDto,
  ) {
    return this.jobs.decide(actor.id, id, 'unpublish', dto);
  }
}
