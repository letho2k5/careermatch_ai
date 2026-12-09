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

@Module({
  imports: [AuthModule],
  controllers: [
    AdminUsersController,
    AdminCompanyController,
    AdminEmployerController,
    EmployerVerificationController,
  ],
  providers: [AdminUsersService, AdminCompanyService, AdminEmployerService],
})
export class AdminModule {}
