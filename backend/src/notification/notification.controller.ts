import {
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Query,
} from '@nestjs/common';
import {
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
import { NotificationQueryDto } from './notification.dto.js';
import { NotificationService } from './notification.service.js';

const notificationSchema = {
  type: 'object' as const,
  required: [
    'id',
    'userId',
    'type',
    'title',
    'body',
    'data',
    'readAt',
    'createdAt',
  ],
  properties: {
    id: { type: 'string' as const, format: 'uuid' },
    userId: { type: 'string' as const, format: 'uuid' },
    type: {
      type: 'string' as const,
      enum: [
        'APPLICATION_UPDATE',
        'JOB_RECOMMENDATION',
        'ACCOUNT_SECURITY',
        'SYSTEM_ANNOUNCEMENT',
      ],
    },
    title: { type: 'string' as const },
    body: { type: 'string' as const },
    data: {
      nullable: true,
      description: 'Optional JSON payload; shape depends on notification type.',
    },
    readAt: { type: 'string' as const, format: 'date-time', nullable: true },
    createdAt: { type: 'string' as const, format: 'date-time' },
  },
};

@ApiTags('notifications')
@Controller('notifications')
@RequireRoles('STUDENT', 'EMPLOYER', 'ADMIN')
export class NotificationController {
  constructor(private readonly notifications: NotificationService) {}
  @Get()
  @ApiOperation({
    summary: 'List notifications',
    description:
      'Returns a paginated list of the authenticated user’s notifications, optionally filtered by read status.',
  })
  @ApiOkResponse({
    description: 'Paginated notifications.',
    schema: {
      type: 'object',
      required: ['data', 'total', 'page', 'limit', 'totalPages'],
      properties: {
        data: { type: 'array', items: notificationSchema },
        total: { type: 'integer' },
        page: { type: 'integer' },
        limit: { type: 'integer' },
        totalPages: { type: 'integer' },
      },
    },
  })
  list(
    @CurrentUser() user: CurrentPrincipal,
    @Query() query: NotificationQueryDto,
  ) {
    return this.notifications.list(user.id, query);
  }
  @Get('unread-count')
  @ApiOperation({
    summary: 'Count unread notifications',
    description:
      'Returns the number of unread notifications belonging to the authenticated user.',
  })
  @ApiOkResponse({
    description: 'Unread notification count.',
    schema: {
      type: 'object',
      required: ['count'],
      properties: { count: { type: 'integer', minimum: 0 } },
    },
  })
  unread(@CurrentUser() user: CurrentPrincipal) {
    return this.notifications.unreadCount(user.id);
  }
  @Patch('read-all')
  @ApiOperation({
    summary: 'Mark all notifications read',
    description:
      'Marks unread notifications belonging to the authenticated user as read.',
  })
  @ApiOkResponse({
    description: 'Number of updated notifications.',
    schema: {
      type: 'object',
      required: ['updated'],
      properties: { updated: { type: 'integer', minimum: 0 } },
    },
  })
  readAll(@CurrentUser() user: CurrentPrincipal) {
    return this.notifications.readAll(user.id);
  }
  @Get(':id')
  @ApiOperation({
    summary: 'Get a notification',
    description:
      'Returns the specified notification owned by the authenticated user.',
  })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiOkResponse({
    description: 'Notification details.',
    schema: notificationSchema,
  })
  @ApiNotFoundResponse({ description: 'Notification unavailable.' })
  detail(
    @CurrentUser() user: CurrentPrincipal,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.notifications.detail(user.id, id);
  }
  @Patch(':id/read')
  @ApiOperation({
    summary: 'Mark a notification read',
    description:
      'Marks an owned notification as read and returns its current state.',
  })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiOkResponse({
    description: 'Updated notification.',
    schema: notificationSchema,
  })
  @ApiNotFoundResponse({ description: 'Notification unavailable.' })
  read(
    @CurrentUser() user: CurrentPrincipal,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.notifications.read(user.id, id);
  }
  @Delete(':id')
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiNotFoundResponse({ description: 'Notification unavailable.' })
  @ApiOperation({
    summary: 'Delete a notification',
    description:
      'Deletes the specified notification if it belongs to the authenticated user.',
  })
  @ApiOkResponse({
    description: 'Notification deleted.',
    schema: {
      type: 'object',
      required: ['deleted'],
      properties: { deleted: { type: 'boolean', enum: [true] } },
    },
  })
  remove(
    @CurrentUser() user: CurrentPrincipal,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.notifications.remove(user.id, id);
  }
}
