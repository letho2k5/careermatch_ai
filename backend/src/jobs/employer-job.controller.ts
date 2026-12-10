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
import {
  ApiBadRequestResponse,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiNoContentResponse,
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
import { CreateJobDto, EmployerJobQueryDto, UpdateJobDto } from './job.dto.js';
import { EmployerJobService } from './employer-job.service.js';
import { skillSchema } from '../student/student-skills-swagger.js';

const uuid = { type: 'string' as const, format: 'uuid' };
const date = { type: 'string' as const, format: 'date-time' };
const nullableString = { type: 'string' as const, nullable: true };
const jobFields = {
  id: uuid,
  companyId: uuid,
  createdByEmployerId: uuid,
  categoryId: { ...uuid, nullable: true },
  title: { type: 'string' as const },
  description: { type: 'string' as const },
  responsibilities: nullableString,
  qualifications: nullableString,
  location: nullableString,
  employmentType: { type: 'string' as const },
  workMode: { type: 'string' as const },
  salaryMin: {
    ...nullableString,
    description: 'Prisma Decimal serialized as a string.',
  },
  salaryMax: {
    ...nullableString,
    description: 'Prisma Decimal serialized as a string.',
  },
  salaryCurrency: { type: 'string' as const },
  status: { type: 'string' as const },
  publishedAt: { ...date, nullable: true },
  expiresAt: { ...date, nullable: true },
  createdAt: date,
  updatedAt: date,
};
const jobSchema = {
  type: 'object' as const,
  required: Object.keys(jobFields),
  properties: jobFields,
};
const jobSkillSchema = {
  type: 'object' as const,
  required: ['jobId', 'skillId', 'isRequired', 'importance', 'createdAt'],
  properties: {
    jobId: uuid,
    skillId: uuid,
    isRequired: { type: 'boolean' as const },
    importance: { type: 'integer' as const },
    createdAt: date,
  },
};
const jobWithSkillsSchema = {
  ...jobSchema,
  required: [...jobSchema.required, 'requiredSkills'],
  properties: {
    ...jobFields,
    requiredSkills: { type: 'array' as const, items: jobSkillSchema },
  },
};
const jobDetailsSchema = {
  ...jobWithSkillsSchema,
  properties: {
    ...jobWithSkillsSchema.properties,
    requiredSkills: {
      type: 'array' as const,
      items: {
        ...jobSkillSchema,
        required: [...jobSkillSchema.required, 'skill'],
        properties: { ...jobSkillSchema.properties, skill: skillSchema },
      },
    },
  },
};

@ApiTags('employer-jobs')
@Controller('employers/me/jobs')
@RequireRoles('EMPLOYER')
export class EmployerJobController {
  constructor(private readonly jobs: EmployerJobService) {}
  @Get()
  @ApiOperation({
    summary: 'List employer jobs',
    description:
      'Returns a paginated list of jobs created by the authenticated employer.',
  })
  @ApiOkResponse({
    description: 'Employer job page.',
    schema: {
      type: 'object',
      required: ['data', 'total', 'page', 'limit'],
      properties: {
        data: { type: 'array', items: jobSchema },
        total: { type: 'integer' },
        page: { type: 'integer' },
        limit: { type: 'integer' },
      },
    },
  })
  @ApiNotFoundResponse({ description: 'Linked company unavailable.' })
  list(@CurrentUser() user: CurrentPrincipal, @Query() q: EmployerJobQueryDto) {
    return this.jobs.list(user.id, q);
  }
  @Post()
  @ApiOperation({
    summary: 'Create a job draft',
    description:
      'Creates a job draft owned by the authenticated employer and associates its requested skill IDs.',
  })
  @ApiCreatedResponse({
    description: 'Created job and skill associations.',
    schema: jobWithSkillsSchema,
  })
  @ApiBadRequestResponse({
    description: 'Invalid job fields, category, skills, salary or deadline.',
  })
  @ApiNotFoundResponse({ description: 'Linked company unavailable.' })
  create(@CurrentUser() user: CurrentPrincipal, @Body() dto: CreateJobDto) {
    return this.jobs.create(user.id, dto);
  }
  @Get(':id')
  @ApiOperation({
    summary: 'Get employer job',
    description:
      'Returns a job created by the authenticated employer with its required skill details.',
  })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiOkResponse({
    description: 'Employer job details.',
    schema: jobDetailsSchema,
  })
  @ApiNotFoundResponse({ description: 'Linked company or job unavailable.' })
  get(
    @CurrentUser() user: CurrentPrincipal,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.jobs.get(user.id, id);
  }
  @Patch(':id')
  @ApiOperation({
    summary: 'Update employer job',
    description:
      'Updates an owned draft or rejected job and its skill associations.',
  })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiOkResponse({
    description: 'Updated job and skill associations.',
    schema: jobWithSkillsSchema,
  })
  @ApiBadRequestResponse({
    description: 'Invalid job fields, category, skills, salary or deadline.',
  })
  @ApiNotFoundResponse({ description: 'Linked company or job unavailable.' })
  @ApiConflictResponse({
    description: 'Only drafts or rejected jobs may be edited.',
  })
  update(
    @CurrentUser() user: CurrentPrincipal,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateJobDto,
  ) {
    return this.jobs.update(user.id, id, dto);
  }
  @Post(':id/submit')
  @ApiOperation({
    summary: 'Submit a job for review',
    description:
      'Submits an owned draft or rejected job for administrator review when the company and deadline are eligible.',
  })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiOkResponse({ description: 'Updated job.', schema: jobSchema })
  @ApiNotFoundResponse({ description: 'Linked company or job unavailable.' })
  @ApiConflictResponse({
    description:
      'Job transition is not allowed or company verification is required.',
  })
  @HttpCode(200)
  submit(
    @CurrentUser() user: CurrentPrincipal,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.jobs.transition(user.id, id, 'submit');
  }
  @Post(':id/close')
  @ApiOperation({
    summary: 'Close an employer job',
    description: 'Closes an owned published or paused job.',
  })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiOkResponse({ description: 'Updated job.', schema: jobSchema })
  @ApiNotFoundResponse({ description: 'Linked company or job unavailable.' })
  @ApiConflictResponse({ description: 'Job transition is not allowed.' })
  @HttpCode(200)
  close(
    @CurrentUser() user: CurrentPrincipal,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.jobs.transition(user.id, id, 'close');
  }
  @Post(':id/reopen')
  @ApiOperation({
    summary: 'Request reopening a job',
    description:
      'Submits an owned closed job for administrator review when the company and deadline are eligible.',
  })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiOkResponse({ description: 'Updated job.', schema: jobSchema })
  @ApiNotFoundResponse({ description: 'Linked company or job unavailable.' })
  @ApiConflictResponse({
    description:
      'Job transition is not allowed or company verification is required.',
  })
  @HttpCode(200)
  reopen(
    @CurrentUser() user: CurrentPrincipal,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.jobs.transition(user.id, id, 'reopen');
  }
  @Delete(':id')
  @ApiOperation({
    summary: 'Delete a job draft',
    description: 'Deletes an owned draft job only when it has no applications.',
  })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiNoContentResponse({ description: 'Job draft deleted.' })
  @ApiNotFoundResponse({ description: 'Linked company or job unavailable.' })
  @ApiConflictResponse({ description: 'Only unused drafts can be deleted.' })
  @HttpCode(204)
  delete(
    @CurrentUser() user: CurrentPrincipal,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.jobs.delete(user.id, id);
  }
}
