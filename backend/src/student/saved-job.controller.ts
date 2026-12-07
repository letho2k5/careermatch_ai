import {
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import {
  CurrentUser,
  RequireRoles,
  type CurrentPrincipal,
} from '../auth/authorization.js';
import { SavedJobQueryDto } from './saved-job.dto.js';
import { SavedJobService } from './saved-job.service.js';

@ApiTags('saved-jobs')
@Controller('students/me/saved-jobs')
@RequireRoles('STUDENT')
export class SavedJobController {
  constructor(private readonly saved: SavedJobService) {}
  @Get() list(
    @CurrentUser() user: CurrentPrincipal,
    @Query() q: SavedJobQueryDto,
  ) {
    return this.saved.list(user.id, q);
  }
  @Post(':jobId') @HttpCode(200) save(
    @CurrentUser() user: CurrentPrincipal,
    @Param('jobId', ParseUUIDPipe) id: string,
  ) {
    return this.saved.save(user.id, id);
  }
  @Delete(':jobId') @HttpCode(200) remove(
    @CurrentUser() user: CurrentPrincipal,
    @Param('jobId', ParseUUIDPipe) id: string,
  ) {
    return this.saved.remove(user.id, id);
  }
  @Get(':jobId/status') status(
    @CurrentUser() user: CurrentPrincipal,
    @Param('jobId', ParseUUIDPipe) id: string,
  ) {
    return this.saved.status(user.id, id);
  }
}
