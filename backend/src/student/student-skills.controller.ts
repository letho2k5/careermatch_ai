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
import { ApiTags } from '@nestjs/swagger';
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

@ApiTags('catalog')
@Controller()
export class CatalogController {
  constructor(private readonly service: StudentSkillsService) {}
  @Get('skills') skills(@Query() query: SkillQueryDto) {
    return this.service.catalog(query);
  }
  @Get('career-categories') categories() {
    return this.service.categories();
  }
}

@ApiTags('students')
@Controller('students/me')
@RequireRoles('STUDENT')
export class StudentSkillsController {
  constructor(private readonly service: StudentSkillsService) {}
  @Get('skills') skills(@CurrentUser() user: CurrentPrincipal) {
    return this.service.skills(user.id);
  }
  @Post('skills') add(
    @CurrentUser() user: CurrentPrincipal,
    @Body() dto: AddSkillDto,
  ) {
    return this.service.add(user.id, dto);
  }
  @Patch('skills/:skillId') update(
    @CurrentUser() user: CurrentPrincipal,
    @Param('skillId', ParseUUIDPipe) id: string,
    @Body() dto: SkillLevelDto,
  ) {
    return this.service.update(user.id, id, dto);
  }
  @Delete('skills/:skillId') @HttpCode(204) remove(
    @CurrentUser() user: CurrentPrincipal,
    @Param('skillId', ParseUUIDPipe) id: string,
  ) {
    return this.service.remove(user.id, id);
  }
  @Get('interests') interests(@CurrentUser() user: CurrentPrincipal) {
    return this.service.interests(user.id);
  }
  @Put('interests') replace(
    @CurrentUser() user: CurrentPrincipal,
    @Body() dto: InterestsDto,
  ) {
    return this.service.replaceInterests(user.id, dto);
  }
}
