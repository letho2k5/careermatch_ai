import { Controller, Get, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { RequireRoles } from '../auth/authorization.js';
import { DashboardQueryDto } from './admin-dashboard.dto.js';
import { AdminDashboardService } from './admin-dashboard.service.js';

@ApiTags('admin-dashboard')
@Controller('admin/dashboard')
@RequireRoles('ADMIN')
export class AdminDashboardController {
  constructor(private readonly dashboard: AdminDashboardService) {}
  @Get() get(@Query() query: DashboardQueryDto) {
    return this.dashboard.get(query);
  }
}
