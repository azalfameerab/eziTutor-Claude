import {
  adminMessagePageSchema,
  adminReportPageSchema,
  adminReportQuerySchema,
  adminStatsSchema,
  adminTutorDetailSchema,
  adminTutorPageSchema,
  adminTutorQuerySchema,
  adminUserPageSchema,
  adminUserQuerySchema,
  approveTutorSchema,
  auditLogPageSchema,
  documentUrlSchema,
  pageQuery,
  reasonSchema,
  updateMessageSchema,
  updateReportSchema,
  updateUserStatusSchema,
} from '@ezitutor/contracts';
import { createZodDto } from '@ezitutor/nest-addons';

export class AdminStatsDto extends createZodDto(adminStatsSchema) {}
export class AdminTutorQueryDto extends createZodDto(adminTutorQuerySchema) {}
export class AdminTutorPageDto extends createZodDto(adminTutorPageSchema) {}
export class AdminTutorDetailDto extends createZodDto(adminTutorDetailSchema) {}
export class ApproveTutorDto extends createZodDto(approveTutorSchema) {}
export class ReasonDto extends createZodDto(reasonSchema) {}
export class DocumentUrlDto extends createZodDto(documentUrlSchema) {}
export class AdminReportQueryDto extends createZodDto(adminReportQuerySchema) {}
export class AdminReportPageDto extends createZodDto(adminReportPageSchema) {}
export class UpdateReportDto extends createZodDto(updateReportSchema) {}
export class AdminUserQueryDto extends createZodDto(adminUserQuerySchema) {}
export class AdminUserPageDto extends createZodDto(adminUserPageSchema) {}
export class UpdateUserStatusDto extends createZodDto(updateUserStatusSchema) {}
export class AdminMessagePageDto extends createZodDto(adminMessagePageSchema) {}
export class UpdateMessageDto extends createZodDto(updateMessageSchema) {}
export class AuditLogPageDto extends createZodDto(auditLogPageSchema) {}
export class AdminPageQueryDto extends createZodDto(pageQuery) {}
