import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module.js';
import { StudentController } from './student.controller.js';
import { StudentService } from './student.service.js';
import {
  CatalogController,
  StudentSkillsController,
} from './student-skills.controller.js';
import { StudentSkillsService } from './student-skills.service.js';

@Module({
  imports: [AuthModule],
  controllers: [StudentController, CatalogController, StudentSkillsController],
  providers: [StudentService, StudentSkillsService],
})
export class StudentModule {}
