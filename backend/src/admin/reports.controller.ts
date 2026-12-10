import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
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
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import {
  CurrentUser,
  RequireRoles,
  type CurrentPrincipal,
} from '../auth/authorization.js';
import {
  CreateReportDto,
  UpdateReportDto,
  ReportQueryDto,
} from './reports.dto.js';
import { ReportsService } from './reports.service.js';

const uuid = { type: 'string' as const, format: 'uuid' };
const date = { type: 'string' as const, format: 'date-time' };
const reportSchema = {
  type: 'object' as const,
  required: [
    'id',
    'targetType',
    'category',
    'targetId',
    'reason',
    'status',
    'createdAt',
  ],
  properties: {
    id: uuid,
    targetType: { type: 'string' as const },
    category: { type: 'string' as const },
    targetId: uuid,
    reason: { type: 'string' as const },
    status: { type: 'string' as const },
    createdAt: date,
  },
};
const listedReportSchema = {
  ...reportSchema,
  required: [...reportSchema.required, 'resolvedAt'],
  properties: {
    ...reportSchema.properties,
    resolvedAt: { ...date, nullable: true },
  },
};
const reportPageSchema = {
  type: 'object' as const,
  required: ['data', 'total', 'page', 'limit'],
  properties: {
    data: { type: 'array' as const, items: listedReportSchema },
    total: { type: 'integer' as const },
    page: { type: 'integer' as const },
    limit: { type: 'integer' as const },
  },
};

@ApiTags('reports')
@Controller('reports')
@RequireRoles('STUDENT', 'EMPLOYER', 'ADMIN', 'ADVISOR')
export class ReportsController {
  constructor(private readonly reports: ReportsService) {}
  @Post()
  @ApiOperation({
    summary: 'Create a report',
    description:
      'Creates a report against an eligible target for the authenticated user; duplicate open reports and excessive requests are rejected.',
  })
  @ApiCreatedResponse({ description: 'Created report.', schema: reportSchema })
  @ApiBadRequestResponse({ description: 'Invalid report reason or request.' })
  @ApiNotFoundResponse({ description: 'Report target unavailable.' })
  @ApiConflictResponse({ description: 'An open report already exists.' })
  @ApiResponse({ status: 429, description: 'Report rate limit exceeded.' })
  create(@CurrentUser() user: CurrentPrincipal, @Body() dto: CreateReportDto) {
    return this.reports.create(user.id, dto);
  }
  @Get('mine')
  @ApiOperation({
    summary: 'List my reports',
    description:
      'Returns a paginated list of reports submitted by the authenticated user.',
  })
  @ApiOkResponse({ description: 'Report page.', schema: reportPageSchema })
  mine(@CurrentUser() user: CurrentPrincipal, @Query() query: ReportQueryDto) {
    return this.reports.list(query, user.id);
  }
}

@ApiTags('admin-reports')
@Controller('admin/reports')
@RequireRoles('ADMIN')
export class AdminReportsController {
  constructor(private readonly reports: ReportsService) {}
  @Get()
  @ApiOperation({
    summary: 'List reports',
    description: 'Returns a paginated report queue for administrators.',
  })
  @ApiOkResponse({ description: 'Report page.', schema: reportPageSchema })
  list(@Query() query: ReportQueryDto) {
    return this.reports.list(query);
  }
  @Get(':id')
  @ApiOperation({
    summary: 'Get report details',
    description:
      'Returns an administrator’s view of a report, including resolution details.',
  })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiOkResponse({
    description: 'Report details.',
    schema: {
      ...listedReportSchema,
      required: [
        ...listedReportSchema.required,
        'resolutionNote',
        'resolverUserId',
      ],
      properties: {
        ...listedReportSchema.properties,
        resolutionNote: { type: 'string', nullable: true },
        resolverUserId: { ...uuid, nullable: true },
      },
    },
  })
  @ApiNotFoundResponse({ description: 'Report unavailable.' })
  detail(@Param('id', ParseUUIDPipe) id: string) {
    return this.reports.detail(id);
  }
  @Patch(':id')
  @ApiOperation({
    summary: 'Update report status',
    description:
      'Updates an eligible report, records an audit event and notifies its reporter when resolution is final.',
  })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiOkResponse({
    description: 'Updated report status.',
    schema: {
      type: 'object',
      required: ['id', 'status', 'resolvedAt'],
      properties: {
        id: uuid,
        status: { type: 'string' },
        resolvedAt: { ...date, nullable: true },
      },
    },
  })
  @ApiNotFoundResponse({ description: 'Report unavailable.' })
  @ApiBadRequestResponse({ description: 'A valid note is required.' })
  @ApiConflictResponse({ description: 'Invalid report transition.' })
  update(
    @CurrentUser() user: CurrentPrincipal,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateReportDto,
  ) {
    return this.reports.update(user.id, id, dto);
  }
}
