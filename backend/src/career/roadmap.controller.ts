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
import { ApiTags } from '@nestjs/swagger';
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

@ApiTags('student-roadmaps')
@Controller('students/me/roadmaps')
@RequireRoles('STUDENT')
export class RoadmapController {
  constructor(private readonly roadmaps: RoadmapService) {}
  @Get() list(@CurrentUser() user: CurrentPrincipal) {
    return this.roadmaps.list(user.id);
  }
  @Post() create(
    @CurrentUser() user: CurrentPrincipal,
    @Body() dto: CreateRoadmapDto,
  ) {
    return this.roadmaps.create(user.id, dto);
  }
  @Get(':id') detail(
    @CurrentUser() user: CurrentPrincipal,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.roadmaps.detail(user.id, id);
  }
  @Get(':id/progress') progress(
    @CurrentUser() user: CurrentPrincipal,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.roadmaps.progress(user.id, id);
  }
  @Patch(':id') update(
    @CurrentUser() user: CurrentPrincipal,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateRoadmapDto,
  ) {
    return this.roadmaps.update(user.id, id, dto);
  }
  @Post(':id/regenerate') regenerate(
    @CurrentUser() user: CurrentPrincipal,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.roadmaps.regenerate(user.id, id);
  }
  @Patch(':id/tasks/:taskId') task(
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
  @Get() list(
    @Query('skillId', new ParseUUIDPipe({ optional: true })) skillId?: string,
  ) {
    return this.roadmaps.learningResources(skillId);
  }
}
