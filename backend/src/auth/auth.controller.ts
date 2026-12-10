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
  ApiOperation,
  ApiAcceptedResponse,
  ApiBadRequestResponse,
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

const principalSchema = {
  type: 'object' as const,
  required: ['id', 'email', 'role', 'status', 'createdAt'],
  properties: {
    id: { type: 'string' as const, format: 'uuid' },
    email: { type: 'string' as const, format: 'email' },
    role: { type: 'string' as const },
    status: { type: 'string' as const },
    createdAt: { type: 'string' as const, format: 'date-time' },
  },
};
const tokenSchema = {
  type: 'object' as const,
  required: ['accessToken', 'refreshToken', 'tokenType', 'expiresIn'],
  properties: {
    accessToken: { type: 'string' as const },
    refreshToken: { type: 'string' as const },
    tokenType: { type: 'string' as const, enum: ['Bearer'] },
    expiresIn: { type: 'integer' as const, example: 900 },
  },
};
const messageSchema = {
  type: 'object' as const,
  required: ['message'],
  properties: { message: { type: 'string' as const } },
  example: {
    message: 'If eligible, instructions may be sent. Please retry if needed.',
  },
};
const statusSchema = (status: string) => ({
  type: 'object' as const,
  required: ['status'],
  properties: { status: { type: 'string' as const, enum: [status] } },
  example: { status },
});

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(
    private readonly auth: AuthService,
    private readonly accountTokens: AccountTokenService,
  ) {}

  @Post('register')
  @ApiOperation({
    summary: 'Register an account',
    description:
      'Creates a student or employer account and sends an email verification message.',
  })
  @UseGuards(AccountRateLimitGuard)
  @ApiCreatedResponse({
    description: 'Account created and verification email sent.',
    schema: principalSchema,
  })
  @ApiConflictResponse({ description: 'Email already registered.' })
  register(@Body() dto: RegisterDto) {
    return this.auth.register(dto);
  }

  @Post('verify-email')
  @ApiOperation({
    summary: 'Verify email',
    description:
      'Consumes a valid email verification token and activates the account.',
  })
  @ApiOkResponse({
    description: 'Email verified.',
    schema: statusSchema('email_verified'),
  })
  @ApiBadRequestResponse({ description: 'Invalid or expired token.' })
  @HttpCode(200)
  @UseGuards(AccountRateLimitGuard)
  verifyEmail(@Body() dto: AccountTokenDto) {
    return this.accountTokens.consume(dto.token, 'EMAIL_VERIFICATION');
  }

  @Post('resend-verification')
  @ApiOperation({
    summary: 'Request verification email',
    description:
      'Returns a generic response regardless of whether the account is eligible.',
  })
  @ApiAcceptedResponse({
    description: 'Request accepted.',
    schema: messageSchema,
  })
  @HttpCode(202)
  @UseGuards(AccountRateLimitGuard)
  resendVerification(@Body() dto: EmailRequestDto) {
    return this.accountTokens.request(dto.email, 'EMAIL_VERIFICATION');
  }

  @Post('forgot-password')
  @ApiOperation({
    summary: 'Request password reset',
    description:
      'Returns a generic response regardless of whether the account is eligible.',
  })
  @ApiAcceptedResponse({
    description: 'Request accepted.',
    schema: messageSchema,
  })
  @HttpCode(202)
  @UseGuards(AccountRateLimitGuard)
  forgotPassword(@Body() dto: EmailRequestDto) {
    return this.accountTokens.request(dto.email, 'PASSWORD_RESET');
  }

  @Post('reset-password')
  @ApiOperation({
    summary: 'Reset password',
    description:
      'Consumes a valid reset token, updates the password and revokes existing sessions.',
  })
  @ApiOkResponse({
    description: 'Password reset.',
    schema: statusSchema('password_reset'),
  })
  @ApiBadRequestResponse({ description: 'Invalid or expired token.' })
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
  @ApiOperation({
    summary: 'Log in',
    description: 'Creates a session for an active account with verified email.',
  })
  @HttpCode(200)
  @UseGuards(AccountRateLimitGuard)
  @ApiOkResponse({
    description:
      'Returns access and refresh tokens for an active verified account.',
    schema: tokenSchema,
  })
  @ApiUnauthorizedResponse({
    description: 'Invalid credentials or account unavailable.',
  })
  login(@Body() dto: LoginDto) {
    return this.auth.login(dto);
  }

  @Post('refresh')
  @ApiOperation({
    summary: 'Rotate refresh token',
    description:
      'Replaces a valid refresh token and issues a new access token.',
  })
  @HttpCode(200)
  @UseGuards(AccountRateLimitGuard)
  @ApiOkResponse({
    description: 'Rotates the refresh token and returns a new access token.',
    schema: tokenSchema,
  })
  @ApiUnauthorizedResponse({
    description: 'Invalid, expired, or reused refresh token.',
  })
  refresh(@Body() dto: RefreshDto) {
    return this.auth.refresh(dto.refreshToken);
  }

  @Post('logout')
  @ApiOperation({
    summary: 'Log out',
    description: 'Revokes the authenticated session and its refresh tokens.',
  })
  @HttpCode(200)
  @ApiBearerAuth()
  @UseGuards(AccessTokenGuard)
  @ApiOkResponse({
    description: 'Revokes the current session and its tokens.',
    schema: statusSchema('logged_out'),
  })
  logout(
    @Req() request: Request & { user: { id: string }; authSessionId: string },
  ) {
    return this.auth.logout(request.user.id, request.authSessionId);
  }

  @Get('me')
  @ApiOperation({
    summary: 'Get current account',
    description:
      'Returns the authenticated account without password credentials.',
  })
  @ApiBearerAuth()
  @UseGuards(AccessTokenGuard)
  @ApiOkResponse({
    description: 'Current user information, without password credentials.',
    schema: principalSchema,
  })
  me(@CurrentUser() user: CurrentPrincipal) {
    return user;
  }
}
