import {
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Query,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import {
  CurrentUser,
  RequireRoles,
  type CurrentPrincipal,
} from '../auth/authorization.js';
import { NotificationQueryDto } from './notification.dto.js';
import { NotificationService } from './notification.service.js';

@ApiTags('notifications')
@Controller('notifications')
@RequireRoles('STUDENT', 'EMPLOYER', 'ADMIN')
export class NotificationController {
  constructor(private readonly notifications: NotificationService) {}
  @Get() list(
    @CurrentUser() user: CurrentPrincipal,
    @Query() query: NotificationQueryDto,
  ) {
    return this.notifications.list(user.id, query);
  }
  @Get('unread-count') unread(@CurrentUser() user: CurrentPrincipal) {
    return this.notifications.unreadCount(user.id);
  }
  @Patch('read-all') readAll(@CurrentUser() user: CurrentPrincipal) {
    return this.notifications.readAll(user.id);
  }
  @Get(':id') detail(
    @CurrentUser() user: CurrentPrincipal,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.notifications.detail(user.id, id);
  }
  @Patch(':id/read') read(
    @CurrentUser() user: CurrentPrincipal,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.notifications.read(user.id, id);
  }
  @Delete(':id') remove(
    @CurrentUser() user: CurrentPrincipal,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.notifications.remove(user.id, id);
  }
}
