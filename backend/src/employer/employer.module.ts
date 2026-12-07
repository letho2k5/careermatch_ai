import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module.js';
import { EmployerController } from './employer.controller.js';
import { EmployerService } from './employer.service.js';
import { StudentModule } from '../student/student.module.js';
import { CandidateController } from './candidate.controller.js';
import { CandidateService } from './candidate.service.js';

@Module({
  imports: [AuthModule, StudentModule],
  controllers: [EmployerController, CandidateController],
  providers: [EmployerService, CandidateService],
})
export class EmployerModule {}
