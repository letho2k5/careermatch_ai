import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module.js';
import {
  AssessmentCatalogController,
  StudentCareerController,
} from './career.controller.js';
import { CareerService } from './career.service.js';
import { SkillGapController } from './skill-gap.controller.js';
import { SkillGapService } from './skill-gap.service.js';
@Module({
  imports: [AuthModule],
  controllers: [
    AssessmentCatalogController,
    StudentCareerController,
    SkillGapController,
  ],
  providers: [CareerService, SkillGapService],
})
export class CareerModule {}
