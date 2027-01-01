import {
  createDocumentSchema,
  createReportSchema,
  ownTutorProfileSchema,
  publicTutorSchema,
  setAvailabilitySchema,
  setLanguagesSchema,
  setOfferingsSchema,
  tutorDocumentSchema,
  tutorPageSchema,
  tutorPrivateSchema,
  tutorSearchSchema,
  updateTutorPrivateSchema,
  updateTutorProfileSchema,
} from '@ezitutor/contracts';
import { createZodDto } from '@ezitutor/nest-addons';

export class TutorSearchDto extends createZodDto(tutorSearchSchema) {}
export class TutorPageDto extends createZodDto(tutorPageSchema) {}
export class PublicTutorDto extends createZodDto(publicTutorSchema) {}
export class OwnTutorProfileDto extends createZodDto(ownTutorProfileSchema) {}
export class UpdateTutorProfileDto extends createZodDto(updateTutorProfileSchema) {}
export class SetOfferingsDto extends createZodDto(setOfferingsSchema) {}
export class SetAvailabilityDto extends createZodDto(setAvailabilitySchema) {}
export class SetLanguagesDto extends createZodDto(setLanguagesSchema) {}
export class TutorPrivateDto extends createZodDto(tutorPrivateSchema) {}
export class UpdateTutorPrivateDto extends createZodDto(updateTutorPrivateSchema) {}
export class CreateDocumentDto extends createZodDto(createDocumentSchema) {}
export class TutorDocumentDto extends createZodDto(tutorDocumentSchema) {}
export class CreateReportDto extends createZodDto(createReportSchema) {}
