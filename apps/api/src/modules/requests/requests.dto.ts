import {
  createContactRequestSchema,
  parentRequestPageSchema,
  parentRequestSchema,
  requestListQuerySchema,
  tutorRequestPageSchema,
  tutorRequestSchema,
  updateContactSharingSchema,
} from '@ezitutor/contracts';
import { createZodDto } from '@ezitutor/nest-addons';

export class CreateContactRequestDto extends createZodDto(createContactRequestSchema) {}
export class UpdateContactSharingDto extends createZodDto(updateContactSharingSchema) {}
export class RequestListQueryDto extends createZodDto(requestListQuerySchema) {}
export class ParentRequestDto extends createZodDto(parentRequestSchema) {}
export class ParentRequestPageDto extends createZodDto(parentRequestPageSchema) {}
export class TutorRequestDto extends createZodDto(tutorRequestSchema) {}
export class TutorRequestPageDto extends createZodDto(tutorRequestPageSchema) {}
