import {
  CanActivate,
  ExecutionContext,
  HttpException,
  Injectable,
} from '@nestjs/common';
import type { Request } from 'express';

/** Process-local protection; use a shared rate limiter when deploying multiple instances. */
@Injectable()
export class AccountRateLimitGuard implements CanActivate {
  private readonly requests = new Map<
    string,
    { count: number; expires: number }
  >();

  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<Request>();
    const now = Date.now();
    for (const [key, entry] of this.requests)
      if (entry.expires <= now) this.requests.delete(key);
    const route = request.route?.path as string;
    const key = `${request.ip ?? request.socket.remoteAddress ?? 'unknown'}:${route}`;
    let entry = this.requests.get(key);
    if (!entry) {
      if (this.requests.size >= 10000)
        throw new HttpException('Too many requests.', 429);
      entry = { count: 0, expires: now + 60000 };
      this.requests.set(key, entry);
    }
    const limit = route?.endsWith('/refresh') ? 60 : 10;
    if (++entry.count > limit)
      throw new HttpException('Too many requests.', 429);
    return true;
  }
}
