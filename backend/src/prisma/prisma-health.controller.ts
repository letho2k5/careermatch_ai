import { Controller, Get } from '@nestjs/common';
import { PrismaService } from './prisma.service.js';

@Controller('health')
export class PrismaHealthController {
  constructor(private readonly prisma: PrismaService) {}

  @Get('database')
  async checkDatabase(): Promise<{ status: 'ok' }> {
    await this.prisma.$queryRaw`SELECT 1`;
    return { status: 'ok' };
  }
}
