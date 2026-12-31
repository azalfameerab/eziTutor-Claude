'use client';
import { ApiError } from '@ezitutor/api-client';
import { fieldErrors } from '@ezitutor/contracts';
import { useCallback, useState } from 'react';

interface Schema {
  safeParse(
    value: unknown,
  ):
    { success: true; data: unknown } | { success: false; error: Parameters<typeof fieldErrors>[0] };
}

/**
 * Small form state shared by web and mobile. Checks with the same schema as the API and shows
 * the API's own field errors. `errors` holds message keys, `formError` an error code.
 */
export function useForm<V extends object>(options: {
  schema?: Schema;
  initial: V;
  /** Turns form values into the request body, for example "" into undefined. */
  prepare?: (values: V) => unknown;
  onSubmit: (values: V) => Promise<unknown>;
}) {
  const [values, setValues] = useState(options.initial);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<ApiError['code'] | null>(null);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  const set = useCallback(<K extends keyof V>(key: K, value: V[K]) => {
    setValues((v) => ({ ...v, [key]: value }));
    setDone(false);
    setErrors((e) => {
      const { [key as string]: _removed, ...rest } = e;
      return rest;
    });
  }, []);

  const submit = async () => {
    if (busy) return;
    setFormError(null);
    setDone(false);
    if (options.schema) {
      const body = options.prepare ? options.prepare(values) : values;
      const parsed = options.schema.safeParse(body);
      if (!parsed.success) {
        setErrors(fieldErrors(parsed.error));
        return;
      }
    }
    setErrors({});
    setBusy(true);
    try {
      await options.onSubmit(values);
      setDone(true);
    } catch (e) {
      const error = e instanceof ApiError ? e : new ApiError('INTERNAL', 0, String(e));
      setErrors(error.fields);
      if (!Object.keys(error.fields).length) setFormError(error.code);
    } finally {
      setBusy(false);
    }
  };

  return { values, set, setValues, errors, setErrors, formError, busy, done, submit };
}
