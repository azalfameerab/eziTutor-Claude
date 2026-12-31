import { Module } from '@nestjs/common';
import { APP_FILTER, APP_GUARD, APP_INTERCEPTOR, APP_PIPE } from '@nestjs/core';
import { ScheduleModule } from '@nestjs/schedule';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { ZodSerializerInterceptor, ZodValidationPipe } from 'nestjs-zod';
import { AuditModule } from './common/audit.service.js';
import { AuthGuard } from './common/auth.js';
import { AllExceptionsFilter } from './common/errors.js';
import { PrismaModule } from './common/prisma.service.js';
import { throttlerOptions } from './common/throttle.js';
import { config } from './config.js';
import { AdminTutorsService } from './modules/admin/admin-tutors.service.js';
import { AdminController } from './modules/admin/admin.controller.js';
import { AdminService } from './modules/admin/admin.service.js';
import { AuthController } from './modules/auth/auth.controller.js';
import { AuthService } from './modules/auth/auth.service.js';
import { CodesService } from './modules/auth/codes.service.js';
import { SessionsService } from './modules/auth/sessions.service.js';
import { CatalogController } from './modules/catalog/catalog.controller.js';
import { CatalogService } from './modules/catalog/catalog.service.js';
import { FilesController, LocalFilesController } from './modules/files/files.controller.js';
import { FilesService } from './modules/files/files.service.js';
import { HealthController } from './modules/health/health.controller.js';
import { JobsController } from './modules/jobs.controller.js';
import { JobsService } from './modules/jobs.service.js';
import { ParentsController } from './modules/parents/parents.controller.js';
import { ContactMessagesController } from './modules/reports/contact-messages.controller.js';
import { ReportsService } from './modules/reports/reports.service.js';
import {
  ParentRequestsController,
  TutorRequestsController,
} from './modules/requests/requests.controller.js';
import { RequestsService } from './modules/requests/requests.service.js';
import { OwnProfileController } from './modules/tutors/own-profile.controller.js';
import { OwnProfileService } from './modules/tutors/own-profile.service.js';
import { TutorsController } from './modules/tutors/tutors.controller.js';
import { TutorsService } from './modules/tutors/tutors.service.js';
import { IdentityService } from './modules/users/identity.service.js';
import { MeController } from './modules/users/me.controller.js';
import { UsersService } from './modules/users/users.service.js';
import { MessagingModule } from './providers/messaging.js';
import { NotificationsModule } from './providers/notifications.service.js';
import { StorageModule } from './providers/storage.js';

@Module({
  imports: [
    PrismaModule,
    AuditModule,
    MessagingModule,
    NotificationsModule,
    StorageModule,
    ThrottlerModule.forRoot(throttlerOptions),
    ScheduleModule.forRoot(),
  ],
  controllers: [
    HealthController,
    JobsController,
    AuthController,
    MeController,
    CatalogController,
    TutorsController,
    OwnProfileController,
    FilesController,
    ...(config.STORAGE_DRIVER === 'local' ? [LocalFilesController] : []),
    ParentsController,
    ParentRequestsController,
    TutorRequestsController,
    ContactMessagesController,
    AdminController,
  ],
  providers: [
    { provide: APP_FILTER, useClass: AllExceptionsFilter },
    { provide: APP_GUARD, useClass: ThrottlerGuard },
    { provide: APP_GUARD, useClass: AuthGuard },
    { provide: APP_PIPE, useClass: ZodValidationPipe },
    // Responses are cut down to their contract, so an extra database field can never leak.
    { provide: APP_INTERCEPTOR, useClass: ZodSerializerInterceptor },
    AuthService,
    CodesService,
    SessionsService,
    IdentityService,
    UsersService,
    CatalogService,
    FilesService,
    TutorsService,
    OwnProfileService,
    ReportsService,
    RequestsService,
    AdminService,
    AdminTutorsService,
    JobsService,
  ],
})
export class AppModule {}
