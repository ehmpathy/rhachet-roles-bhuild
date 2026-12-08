import { type IsoTimeStamp, toMillisecondsSinceEpoch } from 'iso-time';

/**
 * .what = did this clone start before its tree's rhachet bundle was last written; null when
 *         either instant is unknown
 * .why = a live clone keeps the bundle it started with, so its screen read can lag a newer
 *        rhachet; a wait reason that names this tells the supervisor the fix
 * .note = null claims naught: the caller adds no clause, never a false stale claim
 */
export const isPhoneCloneOlderThanBundle = (input: {
  spawnedAt: IsoTimeStamp | null;
  bundleWrittenAt: IsoTimeStamp | null;
}): boolean | null => {
  if (input.spawnedAt === null || input.bundleWrittenAt === null) return null;
  return (
    toMillisecondsSinceEpoch(input.spawnedAt) <
    toMillisecondsSinceEpoch(input.bundleWrittenAt)
  );
};
