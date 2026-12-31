import { uploadUrlResultSchema, uploadUrlSchema } from '@ezitutor/contracts';
import { createZodDto } from 'nestjs-zod';

export class UploadUrlDto extends createZodDto(uploadUrlSchema) {}
export class UploadUrlResultDto extends createZodDto(uploadUrlResultSchema) {}
