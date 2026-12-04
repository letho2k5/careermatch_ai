import { Body, Controller, Post } from '@nestjs/common';
import {
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiTags,
} from '@nestjs/swagger';
import { AuthService } from './auth.service.js';
import { RegisterDto } from './dto/register.dto.js';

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
}
