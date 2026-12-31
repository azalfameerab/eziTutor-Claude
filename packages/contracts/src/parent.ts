import { z } from 'zod';

export const parentSettingsSchema = z.object({
  /** "Show my contact info to tutors". Off by default. */
  shareContactInfo: z.boolean(),
});
export type ParentSettings = z.infer<typeof parentSettingsSchema>;
export const updateParentSettingsSchema = parentSettingsSchema;
