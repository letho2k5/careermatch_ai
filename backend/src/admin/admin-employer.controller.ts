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
import {
  AdminDecisionDto,
  AdminVerificationQueryDto,
} from './admin-users.dto.js';
import { AdminEmployerService } from './admin-employer.service.js';

const uuid = { type: 'string' as const, format: 'uuid' };
const nullableString = { type: 'string' as const, nullable: true };
const verificationSchema = {
  type: 'object' as const,
  required: ['id', 'verificationStatus'],
  properties: {
    id: uuid,
    verificationStatus: { type: 'string' as const },
  },
};
const employerSchema = {
  type: 'object' as const,
  required: [
    'id',
    'userId',
    'companyId',
    'jobTitle',
    'verificationStatus',
    'user',
    'company',
  ],
  properties: {
    id: uuid,
    userId: uuid,
    companyId: { ...uuid, nullable: true },
    jobTitle: nullableString,
    verificationStatus: { type: 'string' as const },
    user: {
      type: 'object' as const,
      required: ['email', 'firstName', 'lastName', 'status'],
      properties: {
        email: { type: 'string' as const, format: 'email' },
        firstName: nullableString,
        lastName: nullableString,
        status: { type: 'string' as const },
      },
    },
    company: {
      type: 'object' as const,
      nullable: true,
      required: ['displayName', 'verificationStatus'],
      properties: {
        displayName: { type: 'string' as const },
        verificationStatus: { type: 'string' as const },
      },
    },
  },
};
const employerPageSchema = {
  type: 'object' as const,
  required: ['data', 'total', 'page', 'limit'],
  properties: {
    data: { type: 'array' as const, items: employerSchema },
    total: { type: 'integer' as const },
    page: { type: 'integer' as const },
    limit: { type: 'integer' as const },
  },
};

@ApiTags('admin-employers')
@Controller('admin/employers')
@RequireRoles('ADMIN')
export class AdminEmployerController {
  constructor(private readonly employers: AdminEmployerService) {}
  @Get()
  @ApiOperation({
    summary: 'List employers',
    description:
      'Returns a paginated employer verification list for administrators, optionally filtered by status and name or email.',
  })
  @ApiOkResponse({
    description: 'Employer verification page.',
    schema: employerPageSchema,
  })
  list(@Query() query: AdminVerificationQueryDto) {
    return this.employers.list(query);
  }
  @Get('pending')
  @ApiOperation({
    summary: 'List pending employers',
    description:
      'Returns a paginated list of employer profiles awaiting verification.',
  })
  @ApiOkResponse({
    description: 'Pending employer verification page.',
    schema: employerPageSchema,
  })
  pending(@Query() query: AdminVerificationQueryDto) {
    return this.employers.list(query, true);
  }
  @Get(':id')
  @ApiOperation({
    summary: 'Get employer verification details',
    description:
      'Returns the administrator view of an employer profile and its associated company.',
  })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiOkResponse({
    description: 'Employer verification details.',
    schema: employerSchema,
  })
  @ApiNotFoundResponse({ description: 'Employer unavailable.' })
  detail(@Param('id', ParseUUIDPipe) id: string) {
    return this.employers.detail(id);
  }
  @Post(':id/verify')
  @ApiOperation({
    summary: 'Verify an employer',
    description:
      'Approves an eligible pending employer, records an audit event and sends a notification.',
  })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiCreatedResponse({
    description: 'Updated employer verification status.',
    schema: verificationSchema,
  })
  @ApiBadRequestResponse({ description: 'Reason is required.' })
  @ApiNotFoundResponse({ description: 'Employer unavailable.' })
  @ApiConflictResponse({
    description: 'Employer is not pending or is not eligible.',
  })
  verify(
    @CurrentUser() actor: CurrentPrincipal,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: AdminDecisionDto,
  ) {
    return this.employers.decide(actor.id, id, 'VERIFIED', dto.reason);
  }
  @Post(':id/reject')
  @ApiOperation({
    summary: 'Reject an employer',
    description:
      'Rejects a pending employer, records an audit event and sends a notification.',
  })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiCreatedResponse({
    description: 'Updated employer verification status.',
    schema: verificationSchema,
  })
  @ApiBadRequestResponse({ description: 'Reason is required.' })
  @ApiNotFoundResponse({ description: 'Employer unavailable.' })
  @ApiConflictResponse({ description: 'Employer is not pending verification.' })
  reject(
    @CurrentUser() actor: CurrentPrincipal,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: AdminDecisionDto,
  ) {
    return this.employers.decide(actor.id, id, 'REJECTED', dto.reason);
  }
}

@ApiTags('employer-verification')
@Controller('employers/me/verification-request')
@RequireRoles('EMPLOYER')
export class EmployerVerificationController {
  constructor(private readonly employers: AdminEmployerService) {}
  @Post()
  @ApiOperation({
    summary: 'Request employer verification',
    description:
      'Requests verification for the authenticated employer when associated with a verified company.',
  })
  @ApiCreatedResponse({
    description: 'Updated employer verification status.',
    schema: verificationSchema,
  })
  @ApiBadRequestResponse({ description: 'A verified company is required.' })
  @ApiNotFoundResponse({ description: 'Employer unavailable.' })
  @ApiConflictResponse({
    description: 'Employer cannot request verification in its current state.',
  })
  request(@CurrentUser() user: CurrentPrincipal) {
    return this.employers.request(user.id);
  }
}
