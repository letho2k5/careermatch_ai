import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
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
  AdminDecisionDto,
  AdminVerificationQueryDto,
} from './admin-users.dto.js';
import { AdminEmployerService } from './admin-employer.service.js';

@ApiTags('admin-employers')
@Controller('admin/employers')
@RequireRoles('ADMIN')
export class AdminEmployerController {
  constructor(private readonly employers: AdminEmployerService) {}
  @Get() list(@Query() query: AdminVerificationQueryDto) {
    return this.employers.list(query);
  }
  @Get('pending') pending(@Query() query: AdminVerificationQueryDto) {
    return this.employers.list(query, true);
  }
  @Get(':id') detail(@Param('id', ParseUUIDPipe) id: string) {
    return this.employers.detail(id);
  }
  @Post(':id/verify') verify(
    @CurrentUser() actor: CurrentPrincipal,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: AdminDecisionDto,
  ) {
    return this.employers.decide(actor.id, id, 'VERIFIED', dto.reason);
  }
  @Post(':id/reject') reject(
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
  @Post() request(@CurrentUser() user: CurrentPrincipal) {
    return this.employers.request(user.id);
  }
}
