import {
  Controller,
  Get,
  INestApplication,
  ValidationPipe,
} from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../src/app.module.js';

@Controller('_test/security')
class SecurityProbeController {
  @Get('failure') fail() {
    throw new Error('SECRET_INTERNAL_SQL_AND_PATH');
  }
}

describe('security hardening (e2e)', () => {
  let app: INestApplication;
  beforeAll(async () => {
    const target = new URL(process.env.DATABASE_URL ?? '');
    if (
      process.env.NODE_ENV !== 'test' ||
      target.hostname !== '127.0.0.1' ||
      target.port !== '5433' ||
      target.pathname !== '/careermatch_flutter_test'
    )
      throw new Error('Unsafe E2E database');
    const module = await Test.createTestingModule({
      imports: [AppModule],
      controllers: [SecurityProbeController],
    }).compile();
    app = module.createNestApplication();
    app.setGlobalPrefix('api/v1');
    app.useGlobalPipes(
      new ValidationPipe({
        transform: true,
        whitelist: true,
        forbidNonWhitelisted: true,
      }),
    );
    await app.init();
  });
  afterAll(async () => {
    await app?.close();
  });
  it('uses safe internal errors without leaking exception details', async () => {
    const result = await request(app.getHttpServer())
      .get('/api/v1/_test/security/failure')
      .expect(500);
    expect(result.body).toEqual({
      statusCode: 500,
      message: 'Internal server error',
    });
    expect(JSON.stringify(result.body)).not.toContain(
      'SECRET_INTERNAL_SQL_AND_PATH',
    );
  });
  it('rate limits login and refresh independently before processing their input', async () => {
    for (const path of ['login', 'refresh']) {
      for (let i = 0; i < (path === 'refresh' ? 60 : 10); i++)
        await request(app.getHttpServer())
          .post(`/api/v1/auth/${path}`)
          .send({})
          .expect(400);
      const limited = await request(app.getHttpServer())
        .post(`/api/v1/auth/${path}`)
        .send({})
        .expect(429);
      expect(limited.body).toMatchObject({
        statusCode: 429,
        message: 'Too many requests.',
      });
    }
  });
  it('rejects privilege fields during registration', async () => {
    const response = await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send({
        email: 'security@example.invalid',
        password: 'Test-only-Password-123!',
        role: 'STUDENT',
        status: 'ACTIVE',
      })
      .expect(400);
    expect(response.body.statusCode).toBe(400);
    expect(JSON.stringify(response.body)).not.toContain(
      'Test-only-Password-123!',
    );
  });
});
