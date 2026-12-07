import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module.js';
import {
  AssessmentCatalogController,
  StudentCareerController,
} from './career.controller.js';
import { CareerService } from './career.service.js';
@Module({
  imports: [AuthModule],
  controllers: [AssessmentCatalogController, StudentCareerController],
  providers: [CareerService],
})
export class CareerModule {}
