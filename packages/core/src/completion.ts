import type { Completion, CompletionKey } from '@ezitutor/contracts';

export interface CompletionInput {
  name: string | null;
  gender: string | null;
  cityId: string | null;
  areaId: string | null;
  qualification: string | null;
  institution: string | null;
  experienceYears: number | null;
  offeringCount: number;
  modeCount: number;
  feeMin: number | null;
  feeMax: number | null;
  slotCount: number;
  languageCount: number;
  intro: string | null;
  phoneVerified: boolean;
  hasPhoto: boolean;
  hasIdDocument: boolean;
  hasDegreeDocument: boolean;
}

/** Photo and documents help parents trust a tutor, but are not needed to go live. */
export function profileCompletion(p: CompletionInput): Completion {
  const item = (key: CompletionKey, done: boolean, required = true) => ({ key, done, required });
  const items = [
    item('basics', !!p.name && !!p.gender),
    item('location', !!p.cityId && !!p.areaId),
    item('education', !!p.qualification && !!p.institution),
    item('experience', p.experienceYears !== null),
    item('subjects', p.offeringCount > 0),
    item('modes', p.modeCount > 0),
    item('fee', p.feeMin !== null && p.feeMax !== null),
    item('availability', p.slotCount > 0),
    item('languages', p.languageCount > 0),
    item('intro', !!p.intro),
    item('phone', p.phoneVerified),
    item('photo', p.hasPhoto, false),
    item('documents', p.hasIdDocument && p.hasDegreeDocument, false),
  ];
  return {
    percent: Math.floor((items.filter((i) => i.done).length / items.length) * 100),
    canSubmit: items.every((i) => i.done || !i.required),
    items,
  };
}
