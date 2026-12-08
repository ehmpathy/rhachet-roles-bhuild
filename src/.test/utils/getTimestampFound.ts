/**
 * .what = the parts of the time-of-day pattern the commit gate forbids, as
 *         .husky/check.timestamps.sh declares them
 * .why = a test that proves a file has no clock must grade it by the gate's own rule, not a
 *        hand-written cousin; getTimestampFound.integration.test.ts keeps each copy equal to the hook
 */
export const CLOCK_COLON_OF_HOOK =
  '([01][0-9]|2[0-3]):[0-5][0-9](:[0-5][0-9])?';
export const CLOCK_DASH_OF_HOOK = 'T([01][0-9]|2[0-3])-[0-5][0-9](-[0-5][0-9])?';
export const ZONE_OF_HOOK = '(Z|[+-][0-9][0-9]:?[0-9][0-9])?';

/**
 * .what = the line the hook composes its timestamp pattern with, verbatim
 * .why = the clamp compares this line to the hook's, so a change to the composition turns it red
 */
export const TIMESTAMP_PATTERN_LINE_OF_HOOK =
  'TIMESTAMP_PATTERN="(T${CLOCK_COLON}|${CLOCK_DASH}|(^|[^0-9:])${CLOCK_COLON})${ZONE}([^0-9]|$)"';

/**
 * .what = the timestamp pattern, composed as the hook composes it
 */
export const TIMESTAMP_PATTERN_OF_HOOK = `(T${CLOCK_COLON_OF_HOOK}|${CLOCK_DASH_OF_HOOK}|(^|[^0-9:])${CLOCK_COLON_OF_HOOK})${ZONE_OF_HOOK}([^0-9]|$)`;

/**
 * .what = the iso-8601 duration pattern the gate strips before it scans
 * .why = a duration is a fixed span, never an instant, so the gate lets it through
 */
export const DURATION_PATTERN_OF_HOOK =
  'P([0-9]+[YMWD])*T([0-9]+[HMS])*[0-9][0-9]:[0-9][0-9](:[0-9][0-9])?';

/**
 * .what = the first line of content the commit gate would reject for a timestamp, or null
 * .why = one check for every test that asserts a written file or task body has no clock
 *
 * .note = mirrors the gate line by line: strip durations, then scan for a time of day
 */
export const getTimestampFound = (input: { content: string }): string | null =>
  input.content
    .split('\n')
    .map((line) => line.replace(new RegExp(DURATION_PATTERN_OF_HOOK, 'g'), ''))
    .find((line) => new RegExp(TIMESTAMP_PATTERN_OF_HOOK).test(line)) ?? null;
