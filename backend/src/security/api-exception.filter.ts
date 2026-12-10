import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import type { Response } from 'express';

@Catch()
export class ApiExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(ApiExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const response = host.switchToHttp().getResponse<Response>();
    const status =
      exception instanceof HttpException
        ? exception.getStatus()
        : HttpStatus.INTERNAL_SERVER_ERROR;
    if (status >= 500) {
      this.logger.error('An internal request error occurred.');
      response
        .status(status)
        .json({ statusCode: status, message: 'Internal server error' });
      return;
    }
    const body =
      exception instanceof HttpException
        ? exception.getResponse()
        : 'Request failed';
    const message =
      typeof body === 'string'
        ? body
        : ((body as { message?: string | string[] }).message ??
          'Request failed');
    response.status(status).json({ statusCode: status, message });
  }
}
