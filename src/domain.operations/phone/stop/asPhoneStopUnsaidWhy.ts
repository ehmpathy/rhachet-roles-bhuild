import type { IsoTimeStamp } from 'iso-time';

import { asPhoneAddressString } from '../address/asPhoneAddressString';
import type {
  PhoneSelfAtStop,
  PhoneSelfUnnamedWhy,
} from '../self/getOnePhoneSelfAtStop';
import { isPhoneCloneOlderThanBundle } from './isPhoneCloneOlderThanBundle';

/**
 * .what = why a stop could not tell a seat its texts: an unnamed seat, a fault of the hook's own,
 *         or a seat keyed by its serial
 */
export type PhoneStopUnsaidWhy =
  | PhoneSelfUnnamedWhy
  | { kind: 'fault'; line: string }
  | {
      kind: 'slugless';
      you: string;
      stale: {
        spawnedAt: IsoTimeStamp;
        bundle: { path: string; changedAt: IsoTimeStamp };
      } | null;
    };

/**
 * .what = the why a stop names for texts it could not tell, from the seat it found
 * .why = one cause per gap; a slugless seat adds "may predate the bundle" only when both instants
 *        say so, since any install rewrites the bundle and a newer one proves only a *may*
 * .note = a named seat has no why; null
 */
export const asPhoneStopUnsaidWhy = (input: {
  seat: PhoneSelfAtStop;
  bundle: { path: string; changedAt: IsoTimeStamp } | null;
}): PhoneStopUnsaidWhy | null => {
  const { seat } = input;
  if (seat.kind === 'named') return null;
  if (seat.kind === 'unnamed') return seat.why;
  const isOlder = isPhoneCloneOlderThanBundle({
    spawnedAt: seat.spawnedAt,
    bundleChangedAt: input.bundle?.changedAt ?? null,
  });
  return {
    kind: 'slugless',
    you: asPhoneAddressString(seat.self.address),
    stale:
      isOlder && seat.spawnedAt && input.bundle
        ? { spawnedAt: seat.spawnedAt, bundle: input.bundle }
        : null,
  };
};
