import { uploadUrlResultSchema, uploadUrlSchema } from '@ezitutor/contracts';
import { createZodDto } from '@ezitutor/nest-addons';

export class UploadUrlDto extends createZodDto(uploadUrlSchema) {}
export class UploadUrlResultDto extends createZodDto(uploadUrlResultSchema) {}
