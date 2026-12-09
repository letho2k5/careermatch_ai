import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import {
  CurrentUser,
  RequireRoles,
  type CurrentPrincipal,
} from '../auth/authorization.js';
import { AdminDecisionDto } from './admin-users.dto.js';
import { AdminJobsService } from './admin-jobs.service.js';

@ApiTags('admin-jobs')
@Controller('admin/jobs')
@RequireRoles('ADMIN')
export class AdminJobsController {
  constructor(private readonly jobs: AdminJobsService) {}
  @Get('pending') list() {
    return this.jobs.list();
  }
  @Post(':id/approve') approve(
    @CurrentUser() actor: CurrentPrincipal,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: AdminDecisionDto,
  ) {
    return this.jobs.decide(actor.id, id, 'approve', dto);
  }
  @Post(':id/reject') reject(
    @CurrentUser() actor: CurrentPrincipal,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: AdminDecisionDto,
  ) {
    return this.jobs.decide(actor.id, id, 'reject', dto);
  }
  @Post(':id/unpublish') unpublish(
    @CurrentUser() actor: CurrentPrincipal,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: AdminDecisionDto,
  ) {
    return this.jobs.decide(actor.id, id, 'unpublish', dto);
  }
}
