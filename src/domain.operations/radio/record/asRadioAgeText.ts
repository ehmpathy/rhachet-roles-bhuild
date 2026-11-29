import { type IsoDuration, toMilliseconds } from 'iso-time';

/**
 * .what = an age, as a human reads it: `31m` under an hour, `2h14m` from an hour up
 * .why = the stop reminder names how long a record has waited; whole minutes are the grain a
 *        30 min bound is judged at
 */
export const asRadioAgeText = (input: { age: IsoDuration }): string => {
  const minutesTotal = Math.floor(
    Math.max(0, toMilliseconds(input.age)) / 60_000,
  );
  if (minutesTotal < 60) return `${minutesTotal}m`;
  const hours = Math.floor(minutesTotal / 60);
  const minutes = String(minutesTotal % 60).padStart(2, '0');
  return `${hours}h${minutes}m`;
};
