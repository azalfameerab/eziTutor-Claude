import { REVIEWED_FIELDS, type OwnTutorProfile, type Role } from '@ezitutor/contracts';

/** Splits an edit into fields that go live now and fields an admin must check first. */
export function splitReviewedFields(input: object) {
  const reviewed: Record<string, unknown> = {};
  const direct: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(input)) {
    if (value === undefined) continue;
    ((REVIEWED_FIELDS as readonly string[]).includes(key) ? reviewed : direct)[key] = value;
  }
  return { reviewed, direct };
}

/** The values a tutor should see in the edit form: waiting changes on top of live ones. */
export function editableProfile(profile: OwnTutorProfile): OwnTutorProfile {
  return { ...profile, ...profile.pendingChanges };
}

export function dashboardPath(role: Role): '/admin' | '/tutor' | '/parent' {
  return role === 'ADMIN' ? '/admin' : role === 'TUTOR' ? '/tutor' : '/parent';
}
