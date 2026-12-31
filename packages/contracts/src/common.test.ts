import { describe, expect, it } from 'vitest';
import { containsContactInfo, normalizePhone } from './common.js';
import { setAvailabilitySchema, updateTutorProfileSchema } from './tutor.js';

describe('normalizePhone', () => {
  it.each(['03001234567', '0300-1234567', '+92 300 1234567', '00923001234567', '923001234567'])(
    'accepts %s',
    (v) => expect(normalizePhone(v)).toBe('+923001234567'),
  );
  it.each(['0421234567', '123', '030012345678', 'abc'])('rejects %s', (v) =>
    expect(normalizePhone(v)).toBeNull(),
  );
});

describe('containsContactInfo', () => {
  it.each(['call 0300 123 4567', 'me@example.com', 'wa.me/92300', 'www.site.pk'])('finds %s', (v) =>
    expect(containsContactInfo(v)).toBe(true),
  );
  it('allows normal text', () =>
    expect(containsContactInfo('I have taught O Level maths since 2012 to 300 students.')).toBe(
      false,
    ));
});

describe('tutor input', () => {
  it('rejects overlapping times', () => {
    const slots = [
      { weekday: 1, startMinute: 900, endMinute: 1000 },
      { weekday: 1, startMinute: 960, endMinute: 1100 },
    ];
    expect(setAvailabilitySchema.safeParse({ slots }).success).toBe(false);
  });
  it('rejects a maximum fee below the minimum', () =>
    expect(updateTutorProfileSchema.safeParse({ feeMin: 9000, feeMax: 5000 }).success).toBe(false));
});
