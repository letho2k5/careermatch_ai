import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Query,
} from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiConflictResponse,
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
import { AdminUserQueryDto, AdminUserStatusDto } from './admin-users.dto.js';
import { AdminUsersService } from './admin-users.service.js';

const uuid = { type: 'string' as const, format: 'uuid' };
const date = { type: 'string' as const, format: 'date-time' };
const nullableString = { type: 'string' as const, nullable: true };
const userSchema = {
  type: 'object' as const,
  required: [
    'id',
    'email',
    'firstName',
    'lastName',
    'role',
    'status',
    'emailVerifiedAt',
    'createdAt',
    'updatedAt',
  ],
  properties: {
    id: uuid,
    email: { type: 'string' as const, format: 'email' },
    firstName: nullableString,
    lastName: nullableString,
    role: { type: 'string' as const },
    status: { type: 'string' as const },
    emailVerifiedAt: { ...date, nullable: true },
    createdAt: date,
    updatedAt: date,
  },
};

@ApiTags('admin-users')
@Controller('admin/users')
@RequireRoles('ADMIN')
export class AdminUsersController {
  constructor(private readonly users: AdminUsersService) {}
  @Get()
  @ApiOperation({
    summary: 'List accounts',
    description:
      'Returns a paginated account list for administrators, optionally filtered by role, status or search term.',
  })
  @ApiOkResponse({
    description: 'Account page without password credentials.',
    schema: {
      type: 'object',
      required: ['data', 'total', 'page', 'limit'],
      properties: {
        data: { type: 'array', items: userSchema },
        total: { type: 'integer' },
        page: { type: 'integer' },
        limit: { type: 'integer' },
      },
    },
  })
  list(@Query() query: AdminUserQueryDto) {
    return this.users.list(query);
  }
  @Get(':id')
  @ApiOperation({
    summary: 'Get account details',
    description:
      'Returns account details without password credentials for administrators.',
  })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiOkResponse({ description: 'Account details.', schema: userSchema })
  @ApiNotFoundResponse({ description: 'User unavailable.' })
  detail(@Param('id', ParseUUIDPipe) id: string) {
    return this.users.detail(id);
  }
  @Get(':id/history')
  @ApiOperation({
    summary: 'Get account audit history',
    description:
      'Returns up to 100 audit events for the specified user account.',
  })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiOkResponse({
    description: 'Account audit events.',
    schema: {
      type: 'array',
      items: {
        type: 'object',
        required: ['id', 'action', 'actorUserId', 'metadata', 'createdAt'],
        properties: {
          id: uuid,
          action: { type: 'string' },
          actorUserId: { ...uuid, nullable: true },
          metadata: {
            nullable: true,
            description: 'Optional JSON metadata for the audit event.',
          },
          createdAt: date,
        },
      },
    },
  })
  @ApiNotFoundResponse({ description: 'User unavailable.' })
  history(@Param('id', ParseUUIDPipe) id: string) {
    return this.users.history(id);
  }
  @Patch(':id/status')
  @ApiOperation({
    summary: 'Change account status',
    description:
      'Activates or suspends an eligible account; suspension revokes its active sessions. Administrators cannot suspend themselves or the last active administrator.',
  })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiOkResponse({ description: 'Updated account.', schema: userSchema })
  @ApiNotFoundResponse({ description: 'User unavailable.' })
  @ApiBadRequestResponse({ description: 'A valid reason is required.' })
  @ApiConflictResponse({ description: 'Account transition is not allowed.' })
  status(
    @CurrentUser() user: CurrentPrincipal,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: AdminUserStatusDto,
  ) {
    return this.users.changeStatus(user.id, id, dto);
  }
}
