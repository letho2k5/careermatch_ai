import { Controller, Get } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { PrismaService } from './prisma.service.js';

@ApiTags('health')
@Controller('health')
export class PrismaHealthController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  @ApiOperation({
    summary: 'Check API availability',
    description: 'Reports whether the API process is responding.',
  })
  @ApiOkResponse({
    description: 'API is responding.',
    schema: {
      type: 'object',
      required: ['status'],
      properties: { status: { type: 'string', enum: ['ok'] } },
    },
  })
  check(): { status: 'ok' } {
    return { status: 'ok' };
  }

  @Get('database')
  @ApiOperation({
    summary: 'Check database connectivity',
    description: 'Executes a PostgreSQL query to check database availability.',
  })
  @ApiOkResponse({
    description: 'The database query succeeded.',
    schema: {
      type: 'object',
      required: ['status'],
      properties: { status: { type: 'string', enum: ['ok'] } },
    },
  })
  async checkDatabase(): Promise<{ status: 'ok' }> {
    await this.prisma.$queryRaw`SELECT 1`;
    return { status: 'ok' };
  }
}
