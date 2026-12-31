import { Global, Injectable, Logger, Module } from '@nestjs/common';
import { createTransport, type Transporter } from 'nodemailer';
import { config } from '../config.js';

/** To add a provider, extend these classes and switch on the driver setting below. */
export abstract class SmsProvider {
  abstract send(to: string, message: string): Promise<void>;
}
export abstract class EmailProvider {
  abstract send(to: string, subject: string, text: string): Promise<void>;
}

@Injectable()
class ConsoleSms extends SmsProvider {
  private readonly logger = new Logger('SMS');
  async send(to: string, message: string) {
    this.logger.log(`${to}: ${message}`);
  }
}

@Injectable()
class WebhookSms extends SmsProvider {
  async send(to: string, message: string) {
    const res = await fetch(config.SMS_WEBHOOK_URL!, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        ...(config.SMS_WEBHOOK_TOKEN && { authorization: `Bearer ${config.SMS_WEBHOOK_TOKEN}` }),
      },
      body: JSON.stringify({ to, message }),
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) throw new Error(`SMS webhook answered ${res.status}`);
  }
}

@Injectable()
class ConsoleEmail extends EmailProvider {
  private readonly logger = new Logger('Email');
  async send(to: string, subject: string, text: string) {
    this.logger.log(`${to}: ${subject} | ${text}`);
  }
}

@Injectable()
class SmtpEmail extends EmailProvider {
  private readonly transport: Transporter = createTransport(config.SMTP_URL);
  async send(to: string, subject: string, text: string) {
    await this.transport.sendMail({ from: config.EMAIL_FROM, to, subject, text });
  }
}

@Global()
@Module({
  providers: [
    { provide: SmsProvider, useClass: config.SMS_DRIVER === 'webhook' ? WebhookSms : ConsoleSms },
    { provide: EmailProvider, useClass: config.EMAIL_DRIVER === 'smtp' ? SmtpEmail : ConsoleEmail },
  ],
  exports: [SmsProvider, EmailProvider],
})
export class MessagingModule {}
