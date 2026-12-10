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
import { AccountTokenService } from './account-token.service.js';
import {
  AccountTokenDto,
  EmailRequestDto,
  ResetPasswordDto,
} from './dto/account-token.dto.js';
import { AccountRateLimitGuard } from './account-rate-limit.guard.js';
import { CurrentUser, type CurrentPrincipal } from './authorization.js';

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(
    private readonly auth: AuthService,
    private readonly accountTokens: AccountTokenService,
  ) {}

  @Post('register')
  @UseGuards(AccountRateLimitGuard)
  @ApiCreatedResponse({
    description: 'Account created and verification email sent.',
  })
  @ApiConflictResponse({ description: 'Email already registered.' })
  register(@Body() dto: RegisterDto) {
    return this.auth.register(dto);
  }

  @Post('verify-email')
  @HttpCode(200)
  @UseGuards(AccountRateLimitGuard)
  verifyEmail(@Body() dto: AccountTokenDto) {
    return this.accountTokens.consume(dto.token, 'EMAIL_VERIFICATION');
  }

  @Post('resend-verification')
  @HttpCode(202)
  @UseGuards(AccountRateLimitGuard)
  resendVerification(@Body() dto: EmailRequestDto) {
    return this.accountTokens.request(dto.email, 'EMAIL_VERIFICATION');
  }

  @Post('forgot-password')
  @HttpCode(202)
  @UseGuards(AccountRateLimitGuard)
  forgotPassword(@Body() dto: EmailRequestDto) {
    return this.accountTokens.request(dto.email, 'PASSWORD_RESET');
  }

  @Post('reset-password')
  @HttpCode(200)
  @UseGuards(AccountRateLimitGuard)
  resetPassword(@Body() dto: ResetPasswordDto) {
    return this.accountTokens.consume(
      dto.token,
      'PASSWORD_RESET',
      dto.password,
    );
  }

  @Post('login')
  @HttpCode(200)
  @UseGuards(AccountRateLimitGuard)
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
  @UseGuards(AccountRateLimitGuard)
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
  me(@CurrentUser() user: CurrentPrincipal) {
    return user;
  }
}
