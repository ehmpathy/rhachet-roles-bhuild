import type { RhachetCloneSayRaw } from '@src/access/sdks/sdkRhachetClone';

/**
 * .what = reads one raw `clone say` result into the fields the phone keys on
 * .why = a say outcome rides in two channels — stdout json on a clean exit, stderr json on a
 *        failure, where the verdict sits in the error's metadata — so one parse serves every reader
 * .note = a stream may carry an info line above its json; the parse starts at the first `{`
 */
export const asPhoneSayRecord = (input: {
  raw: RhachetCloneSayRaw;
}): {
  /** did the say exit clean */
  isExitClean: boolean;
  /** did the channel that should carry the record carry json at all */
  isReadable: boolean;
  /** rhachet's verdict slug: `released`, `enqueued`, `absent`, `buffered`, `withheld`, … */
  verdict: string | null;
  /** rhachet's reason slug for the verdict */
  reason: string | null;
  /** the error message of a failed say */
  message: string | null;
  /** the reach of a clone a say could not reach: `DEAD` or `DEAF` */
  reachState: string | null;
  /** rhachet's cause for that reach */
  reachCause: string | null;
} => {
  // success: the record rides stdout
  if (input.raw.exitCode === 0) {
    const record = asJsonObject({ text: input.raw.stdout });
    return {
      isExitClean: true,
      isReadable: record !== null,
      verdict: asString(record?.verdict),
      reason: asString(record?.reason),
      message: null,
      reachState: null,
      reachCause: null,
    };
  }

  // failure: the error rides stderr; its record rides the metadata
  const error = asJsonObject({ text: input.raw.stderr });
  const metadata = asJsonObjectValue(error?.metadata);
  return {
    isExitClean: false,
    isReadable: error !== null,
    verdict: asString(metadata?.verdict),
    reason: asString(metadata?.reason),
    message: asString(error?.message),
    reachState: asString(error?.reachState) ?? asString(metadata?.reachState),
    reachCause: asString(error?.reachCause) ?? asString(metadata?.reachCause),
  };
};

/**
 * .what = the json object of a stream, from its first `{` to its end; null if none parses
 * .why = a stream that is not json reads as no record, never as a raw SyntaxError, so the caller
 *        names one unreadable say rather than crash the tick
 */
const asJsonObject = (input: {
  text: string;
}): Record<string, unknown> | null => {
  const at = input.text.indexOf('{');
  if (at < 0) return null;
  try {
    return asJsonObjectValue(JSON.parse(input.text.slice(at)));
  } catch (error) {
    if (error instanceof SyntaxError) return null;
    throw error;
  }
};

/**
 * .what = the value as a plain object, or null
 * .why = an array or a scalar where an object belongs reads as absent, never as a record to key on
 */
const asJsonObjectValue = (value: unknown): Record<string, unknown> | null =>
  typeof value === 'object' && value !== null && !Array.isArray(value)
    ? Object.fromEntries(Object.entries(value))
    : null;

/**
 * .what = the value as a string, or null
 * .why = a field that is not a string reads as absent, never coerced, so a verdict of `42` never
 *        matches a slug
 */
const asString = (value: unknown): string | null =>
  typeof value === 'string' ? value : null;
