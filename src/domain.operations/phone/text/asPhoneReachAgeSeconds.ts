import { getDuration, type IsoTimeStamp, toMilliseconds } from 'iso-time';

/**
 * .what = the seconds from a laptop's last reach of this grove to now
 * .why = a thread names how long ago a laptop reached in or took a text, so a stale tether reads
 *        as stale and a take reads with its age; one cast keeps every such age clamped alike
 * .note = a reach stamped at or ahead of this clock (skew between the two groves' clocks) reads as 0,
 *         never a negative span
 */
export const asPhoneReachAgeSeconds = (input: {
  seenAt: IsoTimeStamp;
  at: IsoTimeStamp;
}): number => {
  if (input.seenAt >= input.at) return 0;
  const age = getDuration({
    of: { range: { since: input.seenAt, until: input.at } },
  });
  return toMilliseconds(age) / 1000;
};
