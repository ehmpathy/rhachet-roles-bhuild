import type { IsoTimeStamp } from 'iso-time';

/**
 * .what = whether a clone spawned before its tree's rhachet bundle last changed
 * .why = such a clone may run code older than its tree's; the stop names it as a possible cause
 * .note = either instant absent → false: no claim is made without both facts
 */
export const isPhoneCloneOlderThanBundle = (input: {
  spawnedAt: IsoTimeStamp | null;
  bundleChangedAt: IsoTimeStamp | null;
}): boolean => {
  if (!input.spawnedAt || !input.bundleChangedAt) return false;
  return Date.parse(input.spawnedAt) < Date.parse(input.bundleChangedAt);
};
