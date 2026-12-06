import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module.js';
import { StudentController } from './student.controller.js';
import { StudentService } from './student.service.js';
import {
  CatalogController,
  StudentSkillsController,
} from './student-skills.controller.js';
import { StudentSkillsService } from './student-skills.service.js';
import { CvController } from './cv.controller.js';
import { CvService } from './cv.service.js';
import { CvStorageService } from './cv-storage.service.js';

@Module({
  imports: [AuthModule],
  controllers: [
    StudentController,
    CatalogController,
    StudentSkillsController,
    CvController,
  ],
  providers: [
    StudentService,
    StudentSkillsService,
    CvService,
    CvStorageService,
  ],
})
export class StudentModule {}
