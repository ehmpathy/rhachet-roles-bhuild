import { type IsoDuration, toMilliseconds } from 'iso-time';

/**
 * .what = the stop hook's one time budget, and the roster deadline cut from it
 * .why = a roster wait past the hook's budget lets the dispatcher kill the hook mid-settle, so
 *        texts settle DELIVERED with no reader. both numbers come from here, so a raise of one
 *        can not pass the other
 * .note = the margin is what a fresh node needs to load the package, settle, and print on a
 *         loaded grove (~10s, per the phone suite's own measure)
 */
export const getPhoneStopBudget = (): {
  hookTimeout: IsoDuration;
  rosterDeadline: IsoDuration;
} => {
  const hookTimeout: IsoDuration = 'PT30S';
  const margin: IsoDuration = { seconds: 10 };
  return {
    hookTimeout,
    rosterDeadline: {
      milliseconds: toMilliseconds(hookTimeout) - toMilliseconds(margin),
    },
  };
};
