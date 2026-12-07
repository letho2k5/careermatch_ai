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
  ApplicationQueryDto,
  CreateApplicationDto,
} from './application.dto.js';
import { ApplicationService } from './application.service.js';

@ApiTags('student-applications')
@Controller('students/me/applications')
@RequireRoles('STUDENT')
export class ApplicationController {
  constructor(private readonly applications: ApplicationService) {}
  @Post() create(
    @CurrentUser() user: CurrentPrincipal,
    @Body() dto: CreateApplicationDto,
  ) {
    return this.applications.create(user.id, dto);
  }
  @Get() list(
    @CurrentUser() user: CurrentPrincipal,
    @Query() query: ApplicationQueryDto,
  ) {
    return this.applications.list(user.id, query);
  }
  @Get(':id') detail(
    @CurrentUser() user: CurrentPrincipal,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.applications.detail(user.id, id);
  }
  @Get(':id/history') history(
    @CurrentUser() user: CurrentPrincipal,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.applications.history(user.id, id);
  }
  @Post(':id/withdraw') withdraw(
    @CurrentUser() user: CurrentPrincipal,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.applications.withdraw(user.id, id);
  }
}
