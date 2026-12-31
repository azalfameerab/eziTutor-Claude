import type { RequestStatus } from '@ezitutor/contracts';

/**
 * The single source of truth for who may see whose contact details.
 * Requirement posts must also go through this: choosing an applicant creates a
 * contact request, so no other path may ever return a phone number or email.
 */

/** The request's own choice wins. null means "follow my setting", including later changes. */
export function isSharingContact(override: boolean | null, parentSetting: boolean): boolean {
  return override ?? parentSetting;
}

export function canTutorSeeParentContact(r: {
  status: RequestStatus;
  shareContactOverride: boolean | null;
  parentSetting: boolean;
  parentActive: boolean;
  tutorActive: boolean;
}): boolean {
  return (
    r.parentActive &&
    r.tutorActive &&
    (r.status === 'PENDING' || r.status === 'ACCEPTED') &&
    isSharingContact(r.shareContactOverride, r.parentSetting)
  );
}

export function canParentSeeTutorPhone(r: {
  status: RequestStatus;
  tutorActive: boolean;
}): boolean {
  return r.tutorActive && r.status === 'ACCEPTED';
}
