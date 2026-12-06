import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module.js';
import { EmployerJobController } from './employer-job.controller.js';
import { EmployerJobService } from './employer-job.service.js';

@Module({
  imports: [AuthModule],
  controllers: [EmployerJobController],
  providers: [EmployerJobService],
})
export class JobModule {}
