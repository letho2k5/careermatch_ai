import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module.js';
import {
  OwnCompanyController,
  PublicCompanyController,
} from './company.controller.js';
import { CompanyService } from './company.service.js';

@Module({
  imports: [AuthModule],
  controllers: [OwnCompanyController, PublicCompanyController],
  providers: [CompanyService],
})
export class CompanyModule {}
