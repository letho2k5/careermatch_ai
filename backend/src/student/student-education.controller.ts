import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
} from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiNoContentResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
} from '@nestjs/swagger';
import {
  CurrentUser,
  RequireRoles,
  type CurrentPrincipal,
} from '../auth/authorization.js';
import {
  CreateStudentEducationDto,
  UpdateStudentEducationDto,
} from './student-education.dto.js';
import { StudentEducationService } from './student-education.service.js';

const educationSchema = {
  type: 'object' as const,
  required: [
    'id',
    'studentProfileId',
    'institution',
    'degree',
    'major',
    'period',
    'startMonth',
    'endMonth',
    'gpa',
    'thesis',
    'showGpa',
    'isPrimary',
    'createdAt',
    'updatedAt',
  ],
  properties: {
    id: { type: 'string' as const, format: 'uuid' },
    studentProfileId: { type: 'string' as const, format: 'uuid' },
    institution: { type: 'string' as const },
    degree: { type: 'string' as const, nullable: true },
    major: { type: 'string' as const, nullable: true },
    period: { type: 'string' as const, nullable: true },
    startMonth: { type: 'string' as const, nullable: true },
    endMonth: { type: 'string' as const, nullable: true },
    gpa: { type: 'string' as const, nullable: true },
    thesis: { type: 'string' as const, nullable: true },
    showGpa: { type: 'boolean' as const },
    isPrimary: { type: 'boolean' as const },
    createdAt: { type: 'string' as const, format: 'date-time' },
    updatedAt: { type: 'string' as const, format: 'date-time' },
  },
};

@ApiTags('students')
@Controller('students/me/education')
@RequireRoles('STUDENT')
export class StudentEducationController {
  constructor(private readonly education: StudentEducationService) {}
  @Get()
  @ApiOperation({
    summary: 'List student education records',
    description: 'Lists education belonging to the authenticated student.',
  })
  @ApiOkResponse({
    description: 'Owned education records.',
    schema: { type: 'array', items: educationSchema },
  })
  list(@CurrentUser() user: CurrentPrincipal) {
    return this.education.list(user.id);
  }
  @Post()
  @ApiOperation({
    summary: 'Create a student education record',
    description: 'Creates a record owned by the authenticated student.',
  })
  @ApiBadRequestResponse({
    description: 'Invalid education data or date order.',
  })
  @ApiConflictResponse({
    description: 'The student already has a primary education record.',
  })
  @ApiCreatedResponse({
    description: 'Created record.',
    schema: educationSchema,
  })
  create(
    @CurrentUser() user: CurrentPrincipal,
    @Body() dto: CreateStudentEducationDto,
  ) {
    return this.education.create(user.id, dto);
  }
  @Patch(':id')
  @ApiOperation({
    summary: 'Update a student education record',
    description: 'Updates an owned education record.',
  })
  @ApiBadRequestResponse({
    description: 'Invalid education data or date order.',
  })
  @ApiConflictResponse({
    description: 'The student already has a primary education record.',
  })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiOkResponse({ description: 'Updated record.', schema: educationSchema })
  @ApiNotFoundResponse({ description: 'Education record unavailable.' })
  update(
    @CurrentUser() user: CurrentPrincipal,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateStudentEducationDto,
  ) {
    return this.education.update(user.id, id, dto);
  }
  @Delete(':id')
  @HttpCode(204)
  @ApiOperation({
    summary: 'Delete a student education record',
    description:
      'Deletes an education record owned by the authenticated student.',
  })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiNoContentResponse({ description: 'Record deleted.' })
  @ApiNotFoundResponse({ description: 'Education record unavailable.' })
  remove(
    @CurrentUser() user: CurrentPrincipal,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.education.remove(user.id, id);
  }
}
