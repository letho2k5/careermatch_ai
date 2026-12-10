import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiCreatedResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiQuery,
  ApiTags,
} from '@nestjs/swagger';
import {
  CurrentUser,
  RequireRoles,
  type CurrentPrincipal,
} from '../auth/authorization.js';
import {
  CreateRoadmapDto,
  UpdateRoadmapDto,
  UpdateRoadmapTaskDto,
} from './roadmap.dto.js';
import { RoadmapService } from './roadmap.service.js';
import {
  progressSchema,
  resourceSchema,
  roadmapDetailSchema,
  roadmapSchema,
  roadmapWithMilestonesSchema,
} from './roadmap-swagger.js';

@ApiTags('student-roadmaps')
@Controller('students/me/roadmaps')
@RequireRoles('STUDENT')
export class RoadmapController {
  constructor(private readonly roadmaps: RoadmapService) {}
  @Get()
  @ApiOperation({
    summary: 'List roadmaps',
    description:
      'Returns up to 100 roadmaps owned by the authenticated student.',
  })
  @ApiOkResponse({
    description: 'Student roadmaps.',
    schema: { type: 'array', items: roadmapSchema },
  })
  @ApiNotFoundResponse({ description: 'Student profile unavailable.' })
  list(@CurrentUser() user: CurrentPrincipal) {
    return this.roadmaps.list(user.id);
  }
  @Post()
  @ApiOperation({
    summary: 'Create a roadmap',
    description:
      'Creates or returns a non-archived roadmap for one owned career goal or visible target job, using available structured skill-gap data.',
  })
  @ApiCreatedResponse({
    description: 'Roadmap with milestones and tasks.',
    schema: roadmapWithMilestonesSchema,
  })
  @ApiBadRequestResponse({
    description: 'Invalid target or insufficient structured skill data.',
  })
  @ApiNotFoundResponse({
    description: 'Student profile, active goal or job unavailable.',
  })
  create(@CurrentUser() user: CurrentPrincipal, @Body() dto: CreateRoadmapDto) {
    return this.roadmaps.create(user.id, dto);
  }
  @Get(':id')
  @ApiOperation({
    summary: 'Get roadmap details',
    description:
      'Returns an owned roadmap with milestones, tasks and mapped learning resources.',
  })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiOkResponse({
    description: 'Roadmap details.',
    schema: roadmapDetailSchema,
  })
  @ApiNotFoundResponse({
    description: 'Student profile or roadmap unavailable.',
  })
  detail(
    @CurrentUser() user: CurrentPrincipal,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.roadmaps.detail(user.id, id);
  }
  @Get(':id/progress')
  @ApiOperation({
    summary: 'Get roadmap progress',
    description:
      'Calculates completed task counts and percentages for an owned roadmap and its milestones.',
  })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiOkResponse({ description: 'Roadmap progress.', schema: progressSchema })
  @ApiNotFoundResponse({
    description: 'Student profile or roadmap unavailable.',
  })
  progress(
    @CurrentUser() user: CurrentPrincipal,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.roadmaps.progress(user.id, id);
  }
  @Patch(':id')
  @ApiOperation({
    summary: 'Update a roadmap',
    description:
      'Updates an owned roadmap and returns its milestones and tasks.',
  })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiOkResponse({
    description: 'Updated roadmap.',
    schema: roadmapWithMilestonesSchema,
  })
  @ApiNotFoundResponse({
    description: 'Student profile or roadmap unavailable.',
  })
  update(
    @CurrentUser() user: CurrentPrincipal,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateRoadmapDto,
  ) {
    return this.roadmaps.update(user.id, id, dto);
  }
  @Post(':id/regenerate')
  @ApiOperation({
    summary: 'Regenerate a roadmap',
    description:
      'Adds tasks for newly identified priority skills while preserving existing progress on an owned roadmap.',
  })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiCreatedResponse({
    description: 'Regenerated roadmap.',
    schema: roadmapWithMilestonesSchema,
  })
  @ApiBadRequestResponse({
    description:
      'Target or structured skill data unavailable, or roadmap target changed.',
  })
  @ApiNotFoundResponse({
    description: 'Student profile, roadmap or target unavailable.',
  })
  regenerate(
    @CurrentUser() user: CurrentPrincipal,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.roadmaps.regenerate(user.id, id);
  }
  @Patch(':id/tasks/:taskId')
  @ApiOperation({
    summary: 'Update roadmap task completion',
    description:
      'Updates completion for a task belonging to the authenticated student’s roadmap and recalculates its milestone status.',
  })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiParam({ name: 'taskId', format: 'uuid' })
  @ApiOkResponse({
    description: 'Updated roadmap.',
    schema: roadmapWithMilestonesSchema,
  })
  @ApiNotFoundResponse({
    description: 'Student profile, roadmap or task unavailable.',
  })
  task(
    @CurrentUser() user: CurrentPrincipal,
    @Param('id', ParseUUIDPipe) id: string,
    @Param('taskId', ParseUUIDPipe) taskId: string,
    @Body() dto: UpdateRoadmapTaskDto,
  ) {
    return this.roadmaps.task(user.id, id, taskId, dto.completed);
  }
}

@ApiTags('career-learning-resources')
@Controller('career/learning-resources')
@RequireRoles('STUDENT')
export class LearningResourcesController {
  constructor(private readonly roadmaps: RoadmapService) {}
  @Get()
  @ApiOperation({
    summary: 'List learning resources',
    description:
      'Returns up to 100 learning resources, optionally filtered by a linked skill.',
  })
  @ApiQuery({ name: 'skillId', required: false, type: String, format: 'uuid' })
  @ApiOkResponse({
    description: 'Bounded learning resources.',
    schema: {
      type: 'object',
      required: ['data', 'limit', 'truncated', 'skillLinksAvailable'],
      properties: {
        data: { type: 'array', items: resourceSchema },
        limit: { type: 'integer', enum: [100] },
        truncated: { type: 'boolean' },
        skillLinksAvailable: { type: 'boolean', enum: [true] },
      },
    },
  })
  list(
    @Query('skillId', new ParseUUIDPipe({ optional: true })) skillId?: string,
  ) {
    return this.roadmaps.learningResources(skillId);
  }
}
