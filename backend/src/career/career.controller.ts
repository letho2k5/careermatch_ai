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
import {
  ApiBadRequestResponse,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
} from '@nestjs/swagger';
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
import {
  assessmentDetailSchema,
  assessmentListSchema,
  attemptSchema,
  goalSchema,
  historySchema,
  resultSchema,
  startSchema,
} from './career-swagger.js';

@ApiTags('career-assessments')
@Controller('career/assessments')
export class AssessmentCatalogController {
  constructor(private readonly career: CareerService) {}
  @Get()
  @ApiOperation({
    summary: 'List career assessments',
    description: 'Returns published career assessments and question counts.',
  })
  @ApiOkResponse({
    description: 'Published assessments.',
    schema: { type: 'array', items: assessmentListSchema },
  })
  list() {
    return this.career.catalog();
  }
  @Get(':id')
  @ApiOperation({
    summary: 'Get career assessment',
    description:
      'Returns a published assessment with its questions and options without scoring configuration.',
  })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiOkResponse({
    description: 'Published assessment.',
    schema: assessmentDetailSchema,
  })
  @ApiNotFoundResponse({ description: 'Assessment unavailable.' })
  detail(@Param('id', ParseUUIDPipe) id: string) {
    return this.career.catalogDetail(id);
  }
}
@ApiTags('student-career')
@Controller('students/me')
@RequireRoles('STUDENT')
export class StudentCareerController {
  constructor(private readonly career: CareerService) {}
  @Post('career-assessments')
  @ApiOperation({
    summary: 'Start career assessment',
    description:
      'Creates an assessment attempt owned by the authenticated student using a snapshot of the published assessment.',
  })
  @ApiCreatedResponse({
    description: 'Started assessment attempt.',
    schema: startSchema,
  })
  @ApiNotFoundResponse({
    description: 'Student profile or assessment unavailable.',
  })
  @ApiConflictResponse({
    description: 'Assessment scoring or questions are not configured.',
  })
  start(@CurrentUser() u: CurrentPrincipal, @Body() d: StartAssessmentDto) {
    return this.career.start(u.id, d.assessmentId);
  }
  @Get('career-assessments/history')
  @ApiOperation({
    summary: 'List assessment attempts',
    description:
      'Returns up to 100 assessment attempts owned by the authenticated student.',
  })
  @ApiOkResponse({
    description: 'Assessment attempt history.',
    schema: { type: 'array', items: historySchema },
  })
  @ApiNotFoundResponse({ description: 'Student profile unavailable.' })
  history(@CurrentUser() u: CurrentPrincipal) {
    return this.career.history(u.id);
  }
  @Get('career-assessments/:id')
  @ApiOperation({
    summary: 'Get assessment attempt',
    description:
      'Returns an owned attempt with its public question snapshot and saved answers.',
  })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiOkResponse({ description: 'Assessment attempt.', schema: attemptSchema })
  @ApiNotFoundResponse({
    description: 'Student profile or attempt unavailable.',
  })
  @ApiConflictResponse({
    description: 'Historical attempt snapshot unavailable.',
  })
  attempt(
    @CurrentUser() u: CurrentPrincipal,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.career.attempt(u.id, id);
  }
  @Put('career-assessments/:id/answers')
  @ApiOperation({
    summary: 'Save assessment answers',
    description:
      'Saves answers belonging to an in-progress assessment snapshot owned by the student.',
  })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiOkResponse({
    description: 'Number of submitted answers saved.',
    schema: {
      type: 'object',
      required: ['saved'],
      properties: { saved: { type: 'integer' } },
    },
  })
  @ApiBadRequestResponse({
    description: 'Duplicate or invalid assessment answers.',
  })
  @ApiNotFoundResponse({
    description: 'Student profile or attempt unavailable.',
  })
  @ApiConflictResponse({
    description: 'Assessment already completed or snapshot unavailable.',
  })
  answers(
    @CurrentUser() u: CurrentPrincipal,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() d: SaveAnswersDto,
  ) {
    return this.career.answers(u.id, id, d);
  }
  @Post('career-assessments/:id/submit')
  @ApiOperation({
    summary: 'Submit assessment',
    description:
      'Completes an owned assessment after every question is answered and returns its exploratory rule-based result.',
  })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiCreatedResponse({
    description: 'Calculated assessment result.',
    schema: resultSchema,
  })
  @ApiBadRequestResponse({
    description: 'Every question must have a valid answer.',
  })
  @ApiNotFoundResponse({
    description: 'Student profile or attempt unavailable.',
  })
  @ApiConflictResponse({
    description: 'Assessment already completed or snapshot unavailable.',
  })
  submit(
    @CurrentUser() u: CurrentPrincipal,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.career.submit(u.id, id);
  }
  @Get('career-assessments/:id/result')
  @ApiOperation({
    summary: 'Get assessment result',
    description:
      'Returns the saved result of a completed assessment owned by the student.',
  })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiOkResponse({
    description: 'Saved assessment result.',
    schema: resultSchema,
  })
  @ApiNotFoundResponse({
    description: 'Student profile or attempt unavailable.',
  })
  @ApiConflictResponse({ description: 'Assessment result unavailable.' })
  result(
    @CurrentUser() u: CurrentPrincipal,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.career.result(u.id, id);
  }
  @Get('career-goals')
  @ApiOperation({
    summary: 'List career goals',
    description:
      'Returns up to 100 career goals owned by the authenticated student.',
  })
  @ApiOkResponse({
    description: 'Career goals.',
    schema: { type: 'array', items: goalSchema },
  })
  @ApiNotFoundResponse({ description: 'Student profile unavailable.' })
  goals(@CurrentUser() u: CurrentPrincipal) {
    return this.career.goals(u.id);
  }
  @Post('career-goals')
  @ApiOperation({
    summary: 'Create a career goal',
    description: 'Creates a career goal owned by the authenticated student.',
  })
  @ApiCreatedResponse({
    description: 'Created career goal.',
    schema: goalSchema,
  })
  @ApiBadRequestResponse({ description: 'Invalid title or category.' })
  @ApiNotFoundResponse({ description: 'Student profile unavailable.' })
  createGoal(
    @CurrentUser() u: CurrentPrincipal,
    @Body() d: CreateCareerGoalDto,
  ) {
    return this.career.createGoal(u.id, d);
  }
  @Patch('career-goals/:id')
  @ApiOperation({
    summary: 'Update a career goal',
    description: 'Updates a career goal owned by the authenticated student.',
  })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiOkResponse({ description: 'Updated career goal.', schema: goalSchema })
  @ApiBadRequestResponse({ description: 'Invalid title, status or category.' })
  @ApiNotFoundResponse({
    description: 'Student profile or career goal unavailable.',
  })
  updateGoal(
    @CurrentUser() u: CurrentPrincipal,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() d: UpdateCareerGoalDto,
  ) {
    return this.career.updateGoal(u.id, id, d);
  }
}
