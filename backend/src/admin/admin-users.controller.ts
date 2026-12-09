import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Query,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import {
  CurrentUser,
  RequireRoles,
  type CurrentPrincipal,
} from '../auth/authorization.js';
import { AdminUserQueryDto, AdminUserStatusDto } from './admin-users.dto.js';
import { AdminUsersService } from './admin-users.service.js';

@ApiTags('admin-users')
@Controller('admin/users')
@RequireRoles('ADMIN')
export class AdminUsersController {
  constructor(private readonly users: AdminUsersService) {}
  @Get() list(@Query() query: AdminUserQueryDto) {
    return this.users.list(query);
  }
  @Get(':id') detail(@Param('id', ParseUUIDPipe) id: string) {
    return this.users.detail(id);
  }
  @Get(':id/history') history(@Param('id', ParseUUIDPipe) id: string) {
    return this.users.history(id);
  }
  @Patch(':id/status') status(
    @CurrentUser() user: CurrentPrincipal,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: AdminUserStatusDto,
  ) {
    return this.users.changeStatus(user.id, id, dto);
  }
}
