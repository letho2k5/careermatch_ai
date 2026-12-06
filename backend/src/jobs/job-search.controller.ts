import { Controller, Get, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { JobSearchDto } from './job-search.dto.js';
import { JobSearchService } from './job-search.service.js';

@ApiTags('jobs')
@Controller('jobs')
export class JobSearchController {
  constructor(private readonly jobs: JobSearchService) {}
  @Get() search(@Query() query: JobSearchDto) {
    return this.jobs.search(query);
  }
}
