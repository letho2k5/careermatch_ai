import { Module } from '@nestjs/common';
import { APP_FILTER } from '@nestjs/core';
import { ConfigModule } from '@nestjs/config';
import Joi from 'joi';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { AuthModule } from './auth/auth.module.js';
import { PrismaHealthController } from './prisma/prisma-health.controller.js';
import { PrismaModule } from './prisma/prisma.module.js';
import { StudentModule } from './student/student.module.js';
import { EmployerModule } from './employer/employer.module.js';
import { CareerModule } from './career/career.module.js';
import { MatchingModule } from './matching/matching.module.js';
import { CompanyModule } from './company/company.module.js';
import { JobModule } from './jobs/job.module.js';
import { NotificationModule } from './notification/notification.module.js';
import { AdminModule } from './admin/admin.module.js';
import { ApiExceptionFilter } from './security/api-exception.filter.js';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      validationSchema: Joi.object({
        NODE_ENV: Joi.string()
          .valid('development', 'test', 'production')
          .default('development'),
        HOST: Joi.string().trim().min(1).default('0.0.0.0'),
        PORT: Joi.number().port().default(3001),
        API_PREFIX: Joi.string()
          .pattern(/^[a-zA-Z0-9]+(?:\/[a-zA-Z0-9_-]+)*$/)
          .default('api/v1'),
        CORS_ORIGINS: Joi.string()
          .trim()
          .min(1)
          .default('http://localhost:8080,http://127.0.0.1:8080'),
        DATABASE_URL: Joi.string()
          .uri({ scheme: ['postgresql', 'postgres'] })
          .required(),
        JWT_SECRET: Joi.string()
          .min(32)
          .invalid(
            'replace-with-a-unique-random-secret-of-at-least-32-characters',
          )
          .required(),
      }),
    }),
    PrismaModule,
    AuthModule,
    StudentModule,
    EmployerModule,
    CareerModule,
    MatchingModule,
    CompanyModule,
    JobModule,
    NotificationModule,
    AdminModule,
  ],
  controllers: [AppController, PrismaHealthController],
  providers: [
    AppService,
    { provide: APP_FILTER, useClass: ApiExceptionFilter },
  ],
})
export class AppModule {}
