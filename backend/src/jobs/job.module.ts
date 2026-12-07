import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module.js';
import { EmployerJobController } from './employer-job.controller.js';
import { EmployerJobService } from './employer-job.service.js';
import { JobSearchController } from './job-search.controller.js';
import { JobSearchService } from './job-search.service.js';
import { JobDetailService } from './job-detail.service.js';

@Module({
  imports: [AuthModule],
  controllers: [EmployerJobController, JobSearchController],
  providers: [EmployerJobService, JobSearchService, JobDetailService],
})
export class JobModule {}
