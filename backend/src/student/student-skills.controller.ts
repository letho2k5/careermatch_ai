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
  Put,
  Query,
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
  AddSkillDto,
  InterestsDto,
  SkillLevelDto,
  SkillQueryDto,
} from './student-skills.dto.js';
import { StudentSkillsService } from './student-skills.service.js';
import {
  categorySchema,
  interestSchema,
  skillSchema,
  studentSkillSchema,
} from './student-skills-swagger.js';

@ApiTags('catalog')
@Controller()
export class CatalogController {
  constructor(private readonly service: StudentSkillsService) {}
  @Get('skills')
  @ApiOperation({
    summary: 'List skills',
    description:
      'Returns a paginated skill catalog, optionally filtered by name and category.',
  })
  @ApiOkResponse({
    description: 'Skill catalog page.',
    schema: {
      type: 'object',
      required: ['items', 'total', 'page', 'limit'],
      properties: {
        items: { type: 'array', items: skillSchema },
        total: { type: 'integer' },
        page: { type: 'integer' },
        limit: { type: 'integer' },
      },
    },
  })
  skills(@Query() query: SkillQueryDto) {
    return this.service.catalog(query);
  }
  @Get('career-categories')
  @ApiOperation({
    summary: 'List career categories',
    description: 'Returns the career category catalog ordered by name.',
  })
  @ApiOkResponse({
    description: 'Career categories.',
    schema: { type: 'array', items: categorySchema },
  })
  categories() {
    return this.service.categories();
  }
}

@ApiTags('students')
@Controller('students/me')
@RequireRoles('STUDENT')
export class StudentSkillsController {
  constructor(private readonly service: StudentSkillsService) {}
  @Get('skills')
  @ApiOperation({
    summary: 'List student skills',
    description:
      'Returns the skills declared by the authenticated student with catalog details.',
  })
  @ApiOkResponse({
    description: 'Student skills.',
    schema: { type: 'array', items: studentSkillSchema },
  })
  @ApiNotFoundResponse({ description: 'Student profile unavailable.' })
  skills(@CurrentUser() user: CurrentPrincipal) {
    return this.service.skills(user.id);
  }
  @Post('skills')
  @ApiOperation({
    summary: 'Add a student skill',
    description:
      'Adds a catalog skill and proficiency to the authenticated student’s profile.',
  })
  @ApiCreatedResponse({
    description: 'Student skill added.',
    schema: studentSkillSchema,
  })
  @ApiNotFoundResponse({ description: 'Student profile or skill unavailable.' })
  @ApiConflictResponse({ description: 'Skill already added.' })
  add(@CurrentUser() user: CurrentPrincipal, @Body() dto: AddSkillDto) {
    return this.service.add(user.id, dto);
  }
  @Patch('skills/:skillId')
  @ApiOperation({
    summary: 'Update student skill',
    description:
      'Updates the proficiency of a skill belonging to the authenticated student.',
  })
  @ApiParam({ name: 'skillId', format: 'uuid' })
  @ApiOkResponse({
    description: 'Updated student skill.',
    schema: studentSkillSchema,
  })
  @ApiNotFoundResponse({
    description: 'Student profile or student skill unavailable.',
  })
  update(
    @CurrentUser() user: CurrentPrincipal,
    @Param('skillId', ParseUUIDPipe) id: string,
    @Body() dto: SkillLevelDto,
  ) {
    return this.service.update(user.id, id, dto);
  }
  @Delete('skills/:skillId')
  @ApiOperation({
    summary: 'Remove student skill',
    description: 'Removes a skill belonging to the authenticated student.',
  })
  @ApiParam({ name: 'skillId', format: 'uuid' })
  @ApiNoContentResponse({ description: 'Student skill removed.' })
  @ApiNotFoundResponse({
    description: 'Student profile or student skill unavailable.',
  })
  @HttpCode(204)
  remove(
    @CurrentUser() user: CurrentPrincipal,
    @Param('skillId', ParseUUIDPipe) id: string,
  ) {
    return this.service.remove(user.id, id);
  }
  @Get('interests')
  @ApiOperation({
    summary: 'List career interests',
    description:
      'Returns the authenticated student’s career interests and their category details.',
  })
  @ApiOkResponse({
    description: 'Student career interests.',
    schema: { type: 'array', items: interestSchema },
  })
  @ApiNotFoundResponse({ description: 'Student profile unavailable.' })
  interests(@CurrentUser() user: CurrentPrincipal) {
    return this.service.interests(user.id);
  }
  @Put('interests')
  @ApiOperation({
    summary: 'Replace career interests',
    description:
      'Replaces all career interests for the authenticated student with the supplied category IDs.',
  })
  @ApiOkResponse({
    description: 'Updated career interests.',
    schema: { type: 'array', items: interestSchema },
  })
  @ApiNotFoundResponse({ description: 'Student profile unavailable.' })
  @ApiBadRequestResponse({
    description:
      'One or more career categories are unknown or the request is invalid.',
  })
  replace(@CurrentUser() user: CurrentPrincipal, @Body() dto: InterestsDto) {
    return this.service.replaceInterests(user.id, dto);
  }
}
