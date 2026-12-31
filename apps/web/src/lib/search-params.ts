import { tutorSearchSchema, type TutorSearchInput } from '@ezitutor/contracts';

export type RawParams = Record<string, string | string[] | undefined>;

/** Keeps the filters that make sense and drops the rest, so a bad link still shows tutors. */
export function readSearch(raw: RawParams): TutorSearchInput {
  const out: Record<string, unknown> = {};
  for (const [key, schema] of Object.entries(tutorSearchSchema.shape)) {
    const value = Array.isArray(raw[key]) ? raw[key][0] : raw[key];
    if (!value) continue;
    const parsed = schema.safeParse(value);
    if (parsed.success && key !== 'pageSize') out[key] = parsed.data;
  }
  if (!out.city) delete out.area;
  return out;
}

export function searchHref(values: Record<string, unknown>, path = '/tutors'): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(values))
    if (value !== undefined && value !== '' && !(key === 'page' && Number(value) === 1))
      params.set(key, String(value));
  return params.size ? `${path}?${params}` : path;
}
