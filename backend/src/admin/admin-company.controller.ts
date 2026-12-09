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
import { AdminCompanyService } from './admin-company.service.js';
import {
  AdminDecisionDto,
  AdminVerificationQueryDto,
} from './admin-users.dto.js';

@ApiTags('admin-companies')
@Controller('admin/companies')
@RequireRoles('ADMIN')
export class AdminCompanyController {
  constructor(private readonly companies: AdminCompanyService) {}
  @Get() list(@Query() query: AdminVerificationQueryDto) {
    return this.companies.list(query);
  }
  @Get(':id') detail(@Param('id', ParseUUIDPipe) id: string) {
    return this.companies.detail(id);
  }
  @Post(':id/verify') verify(
    @CurrentUser() actor: CurrentPrincipal,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: AdminDecisionDto,
  ) {
    return this.companies.decide(actor.id, id, 'VERIFIED', dto.reason);
  }
  @Post(':id/reject') reject(
    @CurrentUser() actor: CurrentPrincipal,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: AdminDecisionDto,
  ) {
    return this.companies.decide(actor.id, id, 'REJECTED', dto.reason);
  }
}
