import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module.js';
import {
  AssessmentCatalogController,
  StudentCareerController,
} from './career.controller.js';
import { CareerService } from './career.service.js';
import { SkillGapController } from './skill-gap.controller.js';
import { SkillGapService } from './skill-gap.service.js';
import {
  LearningResourcesController,
  RoadmapController,
} from './roadmap.controller.js';
import { RoadmapService } from './roadmap.service.js';
@Module({
  imports: [AuthModule],
  controllers: [
    AssessmentCatalogController,
    StudentCareerController,
    SkillGapController,
    RoadmapController,
    LearningResourcesController,
  ],
  providers: [CareerService, SkillGapService, RoadmapService],
})
export class CareerModule {}
