import { Body, Controller, Get, Patch } from '@nestjs/common';
import {
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import {
  CurrentUser,
  RequireRoles,
  type CurrentPrincipal,
} from '../auth/authorization.js';
import { StudentService } from './student.service.js';
import { UpdateStudentDto } from './update-student.dto.js';
import {
  completionSchema,
  studentProfileSchema,
} from '../auth/profile-swagger.js';

@ApiTags('students')
@Controller('students/me')
@RequireRoles('STUDENT')
export class StudentController {
  constructor(private readonly students: StudentService) {}
  @Get()
  @ApiOperation({
    summary: 'Get student profile',
    description:
      'Returns the student profile owned by the authenticated student.',
  })
  @ApiOkResponse({
    description: 'Student profile.',
    schema: studentProfileSchema,
  })
  @ApiNotFoundResponse({ description: 'Student profile unavailable.' })
  get(@CurrentUser() user: CurrentPrincipal) {
    return this.students.get(user.id);
  }
  @Patch()
  @ApiOperation({
    summary: 'Update student profile',
    description: 'Updates the authenticated student’s profile and name fields.',
  })
  @ApiOkResponse({
    description: 'Updated student profile.',
    schema: studentProfileSchema,
  })
  @ApiNotFoundResponse({ description: 'Student profile unavailable.' })
  update(@CurrentUser() user: CurrentPrincipal, @Body() dto: UpdateStudentDto) {
    return this.students.update(user.id, dto);
  }
  @Get('profile-completion')
  @ApiOperation({
    summary: 'Get student profile completion',
    description:
      'Counts populated profile fields and returns a rounded percentage for the authenticated student.',
  })
  @ApiOkResponse({
    description: 'Profile completion.',
    schema: completionSchema,
  })
  @ApiNotFoundResponse({ description: 'Student profile unavailable.' })
  completion(@CurrentUser() user: CurrentPrincipal) {
    return this.students.completion(user.id);
  }
}
