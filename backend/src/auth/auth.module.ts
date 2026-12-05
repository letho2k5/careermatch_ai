import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import { AuthController } from './auth.controller.js';
import { AuthService } from './auth.service.js';
import { AccessTokenGuard } from './access-token.guard.js';
import { AccessTokenStrategy } from './access-token.strategy.js';
import { AccountTokenService } from './account-token.service.js';
import { MailModule } from '../mail/mail.module.js';
import { AccountRateLimitGuard } from './account-rate-limit.guard.js';
import { RolesGuard } from './authorization.js';

@Module({
  imports: [
    MailModule,
    JwtModule.registerAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        secret: config.getOrThrow<string>('JWT_SECRET'),
        signOptions: {
          algorithm: 'HS256',
          expiresIn: 900,
          issuer: 'careermatch-ai',
          audience: 'careermatch-mobile',
        },
      }),
    }),
  ],
  controllers: [AuthController],
  providers: [
    AuthService,
    AccountTokenService,
    AccountRateLimitGuard,
    RolesGuard,
    AccessTokenStrategy,
    AccessTokenGuard,
  ],
  exports: [AccessTokenGuard, AccessTokenStrategy, RolesGuard],
})
export class AuthModule {}
