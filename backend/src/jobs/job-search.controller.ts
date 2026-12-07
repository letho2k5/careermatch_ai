import { Controller, Get, Param, ParseUUIDPipe, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { JobSearchDto } from './job-search.dto.js';
import { JobSearchService } from './job-search.service.js';
import { JobDetailService } from './job-detail.service.js';

@ApiTags('jobs')
@Controller('jobs')
export class JobSearchController {
  constructor(
    private readonly jobs: JobSearchService,
    private readonly details: JobDetailService,
  ) {}
  @Get() search(@Query() query: JobSearchDto) {
    return this.jobs.search(query);
  }
  @Get(':id') detail(@Param('id', ParseUUIDPipe) id: string) {
    return this.details.detail(id);
  }
  @Get(':id/skills') skills(@Param('id', ParseUUIDPipe) id: string) {
    return this.details.skills(id);
  }
  @Get(':id/related') related(@Param('id', ParseUUIDPipe) id: string) {
    return this.details.related(id);
  }
}
