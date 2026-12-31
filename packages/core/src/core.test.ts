import type { RequestStatus } from '@ezitutor/contracts';
import { describe, expect, it } from 'vitest';
import {
  canParentSeeTutorPhone,
  canTutorSeeParentContact,
  formatMinute,
  groupByWeekday,
  profileCompletion,
  splitReviewedFields,
  weekdayName,
} from './index.js';

const statuses: RequestStatus[] = ['PENDING', 'ACCEPTED', 'DECLINED', 'CANCELLED', 'EXPIRED'];

describe('contact policy', () => {
  it('shows the tutor phone only after acceptance', () => {
    expect(
      statuses.filter((status) => canParentSeeTutorPhone({ status, tutorActive: true })),
    ).toEqual(['ACCEPTED']);
    expect(canParentSeeTutorPhone({ status: 'ACCEPTED', tutorActive: false })).toBe(false);
  });

  it.each([
    // override, setting, expected
    [null, false, false],
    [null, true, true],
    [true, false, true],
    [false, true, false],
  ])('override %s with setting %s gives %s', (shareContactOverride, parentSetting, expected) => {
    const visible = (status: RequestStatus) =>
      canTutorSeeParentContact({
        status,
        shareContactOverride,
        parentSetting,
        parentActive: true,
        tutorActive: true,
      });
    expect(visible('PENDING')).toBe(expected);
    expect(visible('ACCEPTED')).toBe(expected);
    expect(visible('DECLINED')).toBe(false);
    expect(visible('CANCELLED')).toBe(false);
    expect(visible('EXPIRED')).toBe(false);
  });
});

const complete = {
  name: 'A',
  gender: 'FEMALE',
  cityId: 'c',
  areaId: 'a',
  qualification: 'MASTERS',
  institution: 'PU',
  experienceYears: 0,
  offeringCount: 1,
  modeCount: 1,
  feeMin: 1,
  feeMax: 2,
  slotCount: 1,
  languageCount: 1,
  intro: 'x',
  phoneVerified: true,
  hasPhoto: false,
  hasIdDocument: false,
  hasDegreeDocument: false,
};

describe('completion', () => {
  it('can submit without photo and documents, but is not 100%', () => {
    const c = profileCompletion(complete);
    expect(c.canSubmit).toBe(true);
    expect(c.percent).toBeLessThan(100);
  });
  it('needs a verified phone', () =>
    expect(profileCompletion({ ...complete, phoneVerified: false }).canSubmit).toBe(false));
});

describe('helpers', () => {
  it('splits reviewed fields', () =>
    expect(splitReviewedFields({ intro: 'x', feeMin: 1, gender: undefined })).toEqual({
      reviewed: { intro: 'x' },
      direct: { feeMin: 1 },
    }));
  it('formats times and days', () => {
    expect(formatMinute(990, 'en')).toMatch(/4:30\sPM/);
    expect(weekdayName(0, 'en')).toBe('Monday');
    expect(groupByWeekday([{ weekday: 2, startMinute: 1, endMinute: 2 }])).toHaveLength(1);
  });
});
