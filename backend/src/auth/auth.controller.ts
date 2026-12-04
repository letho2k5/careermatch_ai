import {
  Body,
  Controller,
  Get,
  HttpCode,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import {
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiTags,
  ApiBearerAuth,
  ApiOkResponse,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import type { Request } from 'express';
import { AuthService } from './auth.service.js';
import { AccessTokenGuard } from './access-token.guard.js';
import { LoginDto } from './dto/login.dto.js';
import { RegisterDto } from './dto/register.dto.js';
import { RefreshDto } from './dto/refresh.dto.js';

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Post('register')
  @ApiCreatedResponse({
    description:
      'Account created, pending email verification; no email has been sent.',
  })
  @ApiConflictResponse({ description: 'Email already registered.' })
  register(@Body() dto: RegisterDto) {
    return this.auth.register(dto);
  }

  @Post('login')
  @HttpCode(200)
  @ApiOkResponse({
    description:
      'Returns access and refresh tokens for an active verified account.',
  })
  @ApiUnauthorizedResponse({
    description: 'Invalid credentials or account unavailable.',
  })
  login(@Body() dto: LoginDto) {
    return this.auth.login(dto);
  }

  @Post('refresh')
  @HttpCode(200)
  @ApiOkResponse({
    description: 'Rotates the refresh token and returns a new access token.',
  })
  @ApiUnauthorizedResponse({
    description: 'Invalid, expired, or reused refresh token.',
  })
  refresh(@Body() dto: RefreshDto) {
    return this.auth.refresh(dto.refreshToken);
  }

  @Post('logout')
  @HttpCode(200)
  @ApiBearerAuth()
  @UseGuards(AccessTokenGuard)
  @ApiOkResponse({ description: 'Revokes the current session and its tokens.' })
  logout(
    @Req() request: Request & { user: { id: string }; authSessionId: string },
  ) {
    return this.auth.logout(request.user.id, request.authSessionId);
  }

  @Get('me')
  @ApiBearerAuth()
  @UseGuards(AccessTokenGuard)
  @ApiOkResponse({
    description: 'Current user information, without password credentials.',
  })
  me(@Req() request: Request & { user: unknown }) {
    return request.user;
  }
}
