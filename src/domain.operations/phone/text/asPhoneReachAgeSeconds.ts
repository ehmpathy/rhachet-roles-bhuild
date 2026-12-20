import { getDuration, type IsoTimeStamp, toMilliseconds } from 'iso-time';

/**
 * .what = the seconds from a grove's last pull to now
 * .note = a pull stamped at or ahead of this clock (skew between the two machines) reads as 0,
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
