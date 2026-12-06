import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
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
import { CreateJobDto, EmployerJobQueryDto, UpdateJobDto } from './job.dto.js';
import { EmployerJobService } from './employer-job.service.js';

@ApiTags('employer-jobs')
@Controller('employers/me/jobs')
@RequireRoles('EMPLOYER')
export class EmployerJobController {
  constructor(private readonly jobs: EmployerJobService) {}
  @Get() list(
    @CurrentUser() user: CurrentPrincipal,
    @Query() q: EmployerJobQueryDto,
  ) {
    return this.jobs.list(user.id, q);
  }
  @Post() create(
    @CurrentUser() user: CurrentPrincipal,
    @Body() dto: CreateJobDto,
  ) {
    return this.jobs.create(user.id, dto);
  }
  @Get(':id') get(
    @CurrentUser() user: CurrentPrincipal,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.jobs.get(user.id, id);
  }
  @Patch(':id') update(
    @CurrentUser() user: CurrentPrincipal,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateJobDto,
  ) {
    return this.jobs.update(user.id, id, dto);
  }
  @Post(':id/submit') @HttpCode(200) submit(
    @CurrentUser() user: CurrentPrincipal,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.jobs.transition(user.id, id, 'submit');
  }
  @Post(':id/close') @HttpCode(200) close(
    @CurrentUser() user: CurrentPrincipal,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.jobs.transition(user.id, id, 'close');
  }
  @Post(':id/reopen') @HttpCode(200) reopen(
    @CurrentUser() user: CurrentPrincipal,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.jobs.transition(user.id, id, 'reopen');
  }
  @Delete(':id') @HttpCode(204) delete(
    @CurrentUser() user: CurrentPrincipal,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.jobs.delete(user.id, id);
  }
}
