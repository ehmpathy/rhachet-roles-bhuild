import { type IsoTimeStamp, toMillisecondsSinceEpoch } from 'iso-time';

import type { PhoneStallCause } from '@src/domain.objects/phone/PhoneStallCause';
import type { PhoneTreeInstall } from '@src/domain.objects/phone/PhoneTreeInstall';

/**
 * .what = reads a stall's likely cause from when the seat's host spawned and when its tree's
 *         rhachet was installed
 * .why = the withheld verdict is computed on the receiver's host, by the code that host spawned
 *        with. a fix to the screen classifier reaches only a host spawned after its install, so a
 *        host's age is the one signal that parts "a stale classifier" from "real text in the box"
 */
export const asPhoneStallCause = (input: {
  spawnedAt: IsoTimeStamp | null;
  install: PhoneTreeInstall | null;
}): PhoneStallCause => {
  if (!input.spawnedAt)
    return {
      kind: 'unread',
      why: 'the roster reports no spawn instant for the seat',
    };
  if (!input.install)
    return { kind: 'unread', why: 'the seat tree has no rhachet installed' };
  const isStale =
    toMillisecondsSinceEpoch(input.spawnedAt) <
    toMillisecondsSinceEpoch(input.install.installedAt);
  return {
    kind: isStale ? 'stale' : 'current',
    version: input.install.version,
  };
};
