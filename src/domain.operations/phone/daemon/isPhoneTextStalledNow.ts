import type { IsoTimeStamp } from 'iso-time';

import { isPhoneTextPastStallBound } from './isPhoneTextPastStallBound';

/**
 * .what = is a text whose say is withheld stalled now
 * .why = a text already stalled stays stalled while its say is still withheld, so a lost or fresh
 *        clock never de-escalates it; else it stalls only once its clock is past the bound
 */
export const isPhoneTextStalledNow = (input: {
  stalledBefore: boolean;
  since: IsoTimeStamp | null;
  now: IsoTimeStamp;
}): boolean => {
  // a stall already marked carries
  if (input.stalledBefore) return true;

  // no clock: not stalled yet
  if (input.since === null) return false;

  // a clock: stalled once past the bound
  return isPhoneTextPastStallBound({ since: input.since, now: input.now });
};
