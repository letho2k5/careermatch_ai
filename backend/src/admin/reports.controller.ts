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
import { ApiTags } from '@nestjs/swagger';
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

@ApiTags('reports')
@Controller('reports')
@RequireRoles('STUDENT', 'EMPLOYER', 'ADMIN', 'ADVISOR')
export class ReportsController {
  constructor(private readonly reports: ReportsService) {}
  @Post() create(
    @CurrentUser() user: CurrentPrincipal,
    @Body() dto: CreateReportDto,
  ) {
    return this.reports.create(user.id, dto);
  }
  @Get('mine') mine(
    @CurrentUser() user: CurrentPrincipal,
    @Query() query: ReportQueryDto,
  ) {
    return this.reports.list(query, user.id);
  }
}

@ApiTags('admin-reports')
@Controller('admin/reports')
@RequireRoles('ADMIN')
export class AdminReportsController {
  constructor(private readonly reports: ReportsService) {}
  @Get() list(@Query() query: ReportQueryDto) {
    return this.reports.list(query);
  }
  @Get(':id') detail(@Param('id', ParseUUIDPipe) id: string) {
    return this.reports.detail(id);
  }
  @Patch(':id') update(
    @CurrentUser() user: CurrentPrincipal,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateReportDto,
  ) {
    return this.reports.update(user.id, id, dto);
  }
}
