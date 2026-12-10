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
import { AdminCompanyService } from './admin-company.service.js';
import {
  AdminDecisionDto,
  AdminVerificationQueryDto,
} from './admin-users.dto.js';

const uuid = { type: 'string' as const, format: 'uuid' };
const date = { type: 'string' as const, format: 'date-time' };
const nullableString = { type: 'string' as const, nullable: true };
const companySchema = {
  type: 'object' as const,
  required: [
    'id',
    'displayName',
    'legalName',
    'verificationStatus',
    'createdAt',
    'updatedAt',
  ],
  properties: {
    id: uuid,
    displayName: { type: 'string' as const },
    legalName: nullableString,
    verificationStatus: { type: 'string' as const },
    createdAt: date,
    updatedAt: date,
  },
};
const decisionSchema = {
  type: 'object' as const,
  required: ['id', 'displayName', 'verificationStatus', 'updatedAt'],
  properties: {
    id: uuid,
    displayName: { type: 'string' as const },
    verificationStatus: { type: 'string' as const },
    updatedAt: date,
  },
};

@ApiTags('admin-companies')
@Controller('admin/companies')
@RequireRoles('ADMIN')
export class AdminCompanyController {
  constructor(private readonly companies: AdminCompanyService) {}
  @Get()
  @ApiOperation({
    summary: 'List companies for verification',
    description:
      'Returns a paginated company verification list for administrators, optionally filtered by status or name.',
  })
  @ApiOkResponse({
    description: 'Company verification page.',
    schema: {
      type: 'object',
      required: ['data', 'total', 'page', 'limit'],
      properties: {
        data: { type: 'array', items: companySchema },
        total: { type: 'integer' },
        page: { type: 'integer' },
        limit: { type: 'integer' },
      },
    },
  })
  list(@Query() query: AdminVerificationQueryDto) {
    return this.companies.list(query);
  }
  @Get(':id')
  @ApiOperation({
    summary: 'Get company verification details',
    description:
      'Returns administrative company details, including business number.',
  })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiOkResponse({
    description: 'Company verification details.',
    schema: {
      ...companySchema,
      required: [...companySchema.required, 'businessNumber'],
      properties: {
        ...companySchema.properties,
        businessNumber: nullableString,
      },
    },
  })
  @ApiNotFoundResponse({ description: 'Company unavailable.' })
  detail(@Param('id', ParseUUIDPipe) id: string) {
    return this.companies.detail(id);
  }
  @Post(':id/verify')
  @ApiOperation({
    summary: 'Verify a company',
    description:
      'Approves a pending company, records an audit event and notifies associated employers.',
  })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiCreatedResponse({
    description: 'Updated company verification status.',
    schema: decisionSchema,
  })
  @ApiBadRequestResponse({ description: 'Reason is required.' })
  @ApiNotFoundResponse({ description: 'Company unavailable.' })
  @ApiConflictResponse({ description: 'Company is not pending verification.' })
  verify(
    @CurrentUser() actor: CurrentPrincipal,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: AdminDecisionDto,
  ) {
    return this.companies.decide(actor.id, id, 'VERIFIED', dto.reason);
  }
  @Post(':id/reject')
  @ApiOperation({
    summary: 'Reject a company',
    description:
      'Rejects a pending company, records an audit event and notifies associated employers.',
  })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiCreatedResponse({
    description: 'Updated company verification status.',
    schema: decisionSchema,
  })
  @ApiBadRequestResponse({ description: 'Reason is required.' })
  @ApiNotFoundResponse({ description: 'Company unavailable.' })
  @ApiConflictResponse({ description: 'Company is not pending verification.' })
  reject(
    @CurrentUser() actor: CurrentPrincipal,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: AdminDecisionDto,
  ) {
    return this.companies.decide(actor.id, id, 'REJECTED', dto.reason);
  }
}
