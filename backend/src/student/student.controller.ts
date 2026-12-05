import { Body, Controller, Get, Patch } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import {
  CurrentUser,
  RequireRoles,
  type CurrentPrincipal,
} from '../auth/authorization.js';
import { StudentService } from './student.service.js';
import { UpdateStudentDto } from './update-student.dto.js';

@ApiTags('students')
@Controller('students/me')
@RequireRoles('STUDENT')
export class StudentController {
  constructor(private readonly students: StudentService) {}
  @Get() get(@CurrentUser() user: CurrentPrincipal) {
    return this.students.get(user.id);
  }
  @Patch() update(
    @CurrentUser() user: CurrentPrincipal,
    @Body() dto: UpdateStudentDto,
  ) {
    return this.students.update(user.id, dto);
  }
  @Get('profile-completion') completion(@CurrentUser() user: CurrentPrincipal) {
    return this.students.completion(user.id);
  }
}
