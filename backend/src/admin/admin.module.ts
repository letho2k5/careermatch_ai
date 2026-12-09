import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module.js';
import { AdminUsersController } from './admin-users.controller.js';
import { AdminUsersService } from './admin-users.service.js';
import { AdminCompanyController } from './admin-company.controller.js';
import { AdminCompanyService } from './admin-company.service.js';
import {
  AdminEmployerController,
  EmployerVerificationController,
} from './admin-employer.controller.js';
import { AdminEmployerService } from './admin-employer.service.js';
import { AdminJobsController } from './admin-jobs.controller.js';
import { AdminJobsService } from './admin-jobs.service.js';
import {
  ReportsController,
  AdminReportsController,
} from './reports.controller.js';
import { ReportsService } from './reports.service.js';
import { AdminDashboardController } from './admin-dashboard.controller.js';
import { AdminDashboardService } from './admin-dashboard.service.js';

@Module({
  imports: [AuthModule],
  controllers: [
    AdminUsersController,
    AdminCompanyController,
    AdminEmployerController,
    EmployerVerificationController,
    AdminJobsController,
    ReportsController,
    AdminReportsController,
    AdminDashboardController,
  ],
  providers: [
    AdminUsersService,
    AdminCompanyService,
    AdminEmployerService,
    AdminJobsService,
    ReportsService,
    AdminDashboardService,
  ],
})
export class AdminModule {}
