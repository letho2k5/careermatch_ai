import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import nodemailer from 'nodemailer';

@Injectable()
export class MailService {
  constructor(private readonly config: ConfigService) {}

  async sendVerification(to: string, token: string) {
    await this.send(to, token, 'VERIFY', 'Verify your email');
  }

  async sendPasswordReset(to: string, token: string) {
    await this.send(to, token, 'RESET', 'Reset your password');
  }

  private async send(
    to: string,
    token: string,
    purpose: 'VERIFY' | 'RESET',
    subject: string,
  ) {
    const host = this.config.get<string>('SMTP_HOST');
    const from = this.config.get<string>('MAIL_FROM');
    const target = this.config.get<string>(`APP_${purpose}_URL`);
    const user = this.config.get<string>('SMTP_USER');
    const pass = this.config.get<string>('SMTP_PASS');
    if (!host || !from || !target || Boolean(user) !== Boolean(pass))
      throw new ServiceUnavailableException(
        'Email service unavailable. Please retry.',
      );
    try {
      const url = new URL(target);
      if (
        !['http:', 'https:'].includes(url.protocol) ||
        (this.config.get('NODE_ENV') === 'production' &&
          url.protocol !== 'https:')
      )
        throw new Error('Invalid email URL');
      url.searchParams.set('token', token);
      const port = Number(this.config.get('SMTP_PORT') ?? 587);
      if (!Number.isInteger(port) || port < 1 || port > 65535)
        throw new Error('Invalid SMTP port');
      const transport = nodemailer.createTransport({
        host,
        port,
        secure: port === 465,
        requireTLS:
          this.config.get('NODE_ENV') === 'production' && port !== 465,
        auth: user && pass ? { user, pass } : undefined,
        connectionTimeout: 10000,
        socketTimeout: 10000,
      });
      await transport.sendMail({
        from,
        to,
        subject,
        text: `${subject}: ${url.toString()}\nIf you did not request this, ignore this message.`,
      });
    } catch {
      throw new ServiceUnavailableException(
        'Email service unavailable. Please retry.',
      );
    }
  }
}
