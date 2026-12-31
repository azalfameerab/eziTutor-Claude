import { Global, Injectable, Logger, Module } from '@nestjs/common';
import { inBackground } from '../common/background.js';
import { PrismaService } from '../common/prisma.service.js';
import { config } from '../config.js';
import { EmailProvider } from './messaging.js';

const TEXT = {
  requestReceived: {
    subject: 'A parent wants to contact you',
    body: 'You have a new request on eziTutor. Open it to accept or decline:',
    path: '/tutor/requests',
  },
  requestAccepted: {
    subject: 'A tutor accepted your request',
    body: 'Good news. A tutor accepted your request. Their phone number is on your dashboard:',
    path: '/parent',
  },
  requestDeclined: {
    subject: 'A tutor could not take your request',
    body: 'A tutor declined your request. You can look for another tutor here:',
    path: '/tutors',
  },
  profileApproved: {
    subject: 'Your profile is approved',
    body: 'Parents can now see your latest profile. You can check it here:',
    path: '/tutor',
  },
  profileRejected: {
    subject: 'Your profile needs a change',
    body: 'Our team asked for a change to your profile. See what to fix here:',
    path: '/tutor',
  },
} as const;

/**
 * One place to tell a user that something happened. WhatsApp and push can be added here later.
 * Messages never hold names, phone numbers or other personal details.
 */
@Injectable()
export class NotificationsService {
  private readonly logger = new Logger(NotificationsService.name);
  constructor(
    private readonly prisma: PrismaService,
    private readonly email: EmailProvider,
  ) {}

  /** Never throws and is not awaited by callers: a failed email must not break an action. */
  notify(userId: string, event: keyof typeof TEXT): void {
    inBackground(
      this.deliver(userId, event).catch((e: unknown) =>
        this.logger.error(`Could not send ${event}: ${String(e)}`),
      ),
    );
  }

  private async deliver(userId: string, event: keyof typeof TEXT) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user?.email || !user.emailVerifiedAt || user.status !== 'ACTIVE') return;
    const { subject, body, path } = TEXT[event];
    await this.email.send(user.email, subject, `${body}\n${config.WEB_URL}${path}`);
  }
}

@Global()
@Module({ providers: [NotificationsService], exports: [NotificationsService] })
export class NotificationsModule {}
