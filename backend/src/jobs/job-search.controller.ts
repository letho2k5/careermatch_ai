import { Controller, Get, Param, ParseUUIDPipe, Query } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
} from '@nestjs/swagger';
import { JobSearchDto } from './job-search.dto.js';
import { JobSearchService } from './job-search.service.js';
import { JobDetailService } from './job-detail.service.js';

const uuid = { type: 'string' as const, format: 'uuid' };
const nullableString = { type: 'string' as const, nullable: true };
const nullableDate = {
  type: 'string' as const,
  format: 'date-time',
  nullable: true,
};
const jobCompanySchema = {
  type: 'object' as const,
  required: ['id', 'displayName', 'logoUrl'],
  properties: {
    id: uuid,
    displayName: { type: 'string' as const },
    logoUrl: nullableString,
  },
};
const jobFields = {
  id: uuid,
  title: { type: 'string' as const },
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
  publishedAt: nullableDate,
  expiresAt: nullableDate,
};
const baseJobKeys = Object.keys(jobFields);
const jobSkillSchema = {
  type: 'object' as const,
  required: ['isRequired', 'importance', 'skill'],
  properties: {
    isRequired: { type: 'boolean' as const },
    importance: { type: 'integer' as const },
    skill: {
      type: 'object' as const,
      required: ['id', 'name'],
      properties: { id: uuid, name: { type: 'string' as const } },
    },
  },
};
const categorySchema = {
  type: 'object' as const,
  nullable: true,
  required: ['id', 'name'],
  properties: { id: uuid, name: { type: 'string' as const } },
};
const relatedJobSchema = {
  type: 'object' as const,
  required: [...baseJobKeys, 'company'],
  properties: { ...jobFields, company: jobCompanySchema },
};
const searchJobSchema = {
  type: 'object' as const,
  required: [...baseJobKeys, 'company', 'category', 'requiredSkills'],
  properties: {
    ...jobFields,
    company: jobCompanySchema,
    category: categorySchema,
    requiredSkills: {
      type: 'array' as const,
      items: {
        type: 'object' as const,
        required: ['skill'],
        properties: { skill: jobSkillSchema.properties.skill },
      },
    },
  },
};
const detailSchema = {
  type: 'object' as const,
  required: [
    ...baseJobKeys,
    'description',
    'responsibilities',
    'qualifications',
    'category',
    'company',
    'requiredSkills',
  ],
  properties: {
    ...jobFields,
    description: { type: 'string' as const },
    responsibilities: nullableString,
    qualifications: nullableString,
    category: categorySchema,
    company: {
      ...jobCompanySchema,
      required: [
        ...jobCompanySchema.required,
        'websiteUrl',
        'industry',
        'description',
        'headquarters',
        'size',
      ],
      properties: {
        ...jobCompanySchema.properties,
        websiteUrl: nullableString,
        industry: nullableString,
        description: nullableString,
        headquarters: nullableString,
        size: nullableString,
      },
    },
    requiredSkills: { type: 'array' as const, items: jobSkillSchema },
  },
};

@ApiTags('jobs')
@Controller('jobs')
export class JobSearchController {
  constructor(
    private readonly jobs: JobSearchService,
    private readonly details: JobDetailService,
  ) {}
  @Get()
  @ApiOperation({
    summary: 'Search public jobs',
    description:
      'Searches currently visible published jobs with filters, sorting and pagination.',
  })
  @ApiOkResponse({
    description: 'Paginated public jobs.',
    schema: {
      type: 'object',
      required: ['data', 'total', 'page', 'limit', 'totalPages'],
      properties: {
        data: { type: 'array', items: searchJobSchema },
        total: { type: 'integer' },
        page: { type: 'integer' },
        limit: { type: 'integer' },
        totalPages: { type: 'integer' },
      },
    },
  })
  @ApiBadRequestResponse({
    description: 'Invalid search parameters or salary range.',
  })
  search(@Query() query: JobSearchDto) {
    return this.jobs.search(query);
  }
  @Get(':id')
  @ApiOperation({
    summary: 'Get public job details',
    description: 'Returns details of an eligible published job.',
  })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiOkResponse({ description: 'Public job details.', schema: detailSchema })
  @ApiNotFoundResponse({ description: 'Job unavailable.' })
  detail(@Param('id', ParseUUIDPipe) id: string) {
    return this.details.detail(id);
  }
  @Get(':id/skills')
  @ApiOperation({
    summary: 'List job skills',
    description: 'Returns skill requirements for an eligible published job.',
  })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiOkResponse({
    description: 'Job skill requirements.',
    schema: { type: 'array', items: jobSkillSchema },
  })
  @ApiNotFoundResponse({ description: 'Job unavailable.' })
  skills(@Param('id', ParseUUIDPipe) id: string) {
    return this.details.skills(id);
  }
  @Get(':id/related')
  @ApiOperation({
    summary: 'List related jobs',
    description:
      'Returns up to ten visible jobs sharing the source job’s category or required skills.',
  })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiOkResponse({
    description: 'Related jobs.',
    schema: { type: 'array', items: relatedJobSchema },
  })
  @ApiNotFoundResponse({ description: 'Job unavailable.' })
  related(@Param('id', ParseUUIDPipe) id: string) {
    return this.details.related(id);
  }
}
