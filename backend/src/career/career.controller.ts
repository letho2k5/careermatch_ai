import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Put,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import {
  CurrentUser,
  RequireRoles,
  type CurrentPrincipal,
} from '../auth/authorization.js';
import {
  CreateCareerGoalDto,
  SaveAnswersDto,
  StartAssessmentDto,
  UpdateCareerGoalDto,
} from './career.dto.js';
import { CareerService } from './career.service.js';

@ApiTags('career-assessments')
@Controller('career/assessments')
export class AssessmentCatalogController {
  constructor(private readonly career: CareerService) {}
  @Get() list() {
    return this.career.catalog();
  }
  @Get(':id') detail(@Param('id', ParseUUIDPipe) id: string) {
    return this.career.catalogDetail(id);
  }
}
@ApiTags('student-career')
@Controller('students/me')
@RequireRoles('STUDENT')
export class StudentCareerController {
  constructor(private readonly career: CareerService) {}
  @Post('career-assessments') start(
    @CurrentUser() u: CurrentPrincipal,
    @Body() d: StartAssessmentDto,
  ) {
    return this.career.start(u.id, d.assessmentId);
  }
  @Get('career-assessments/history') history(
    @CurrentUser() u: CurrentPrincipal,
  ) {
    return this.career.history(u.id);
  }
  @Get('career-assessments/:id') attempt(
    @CurrentUser() u: CurrentPrincipal,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.career.attempt(u.id, id);
  }
  @Put('career-assessments/:id/answers') answers(
    @CurrentUser() u: CurrentPrincipal,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() d: SaveAnswersDto,
  ) {
    return this.career.answers(u.id, id, d);
  }
  @Post('career-assessments/:id/submit') submit(
    @CurrentUser() u: CurrentPrincipal,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.career.submit(u.id, id);
  }
  @Get('career-assessments/:id/result') result(
    @CurrentUser() u: CurrentPrincipal,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.career.result(u.id, id);
  }
  @Get('career-goals') goals(@CurrentUser() u: CurrentPrincipal) {
    return this.career.goals(u.id);
  }
  @Post('career-goals') createGoal(
    @CurrentUser() u: CurrentPrincipal,
    @Body() d: CreateCareerGoalDto,
  ) {
    return this.career.createGoal(u.id, d);
  }
  @Patch('career-goals/:id') updateGoal(
    @CurrentUser() u: CurrentPrincipal,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() d: UpdateCareerGoalDto,
  ) {
    return this.career.updateGoal(u.id, id, d);
  }
}
