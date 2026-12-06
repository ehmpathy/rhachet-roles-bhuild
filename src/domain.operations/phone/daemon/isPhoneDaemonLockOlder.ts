import {
  PHONE_DAEMON_PROTOCOL,
  type PhoneDaemonLock,
} from '@src/access/daos/daoPhoneDaemon';

/**
 * .what = does this lock's owner run an older release than `version`
 * .why = a grove daemon of an older release must give way to a newer one, so every tree is served
 *        by the newest code a tree on the grove has; a newer owner is never stopped by an older
 *        sender, or two trees on two releases would stop each other's daemon on each send
 * .note = an older protocol is older, whatever its version; a lock that names no version is older;
 *         an equal version is not older
 */
export const isPhoneDaemonLockOlder = (input: {
  lock: Pick<PhoneDaemonLock, 'protocol' | 'version'>;
  version: string;
}): boolean => {
  if (input.lock.protocol === null) return true;
  if (input.lock.protocol !== PHONE_DAEMON_PROTOCOL)
    return input.lock.protocol < PHONE_DAEMON_PROTOCOL;
  if (input.lock.version === null) return true;
  return asVersionOrder({ a: input.lock.version, b: input.version }) < 0;
};

/**
 * .what = compares two dotted versions part by part: <0 when a is older, 0 when equal, >0 when newer
 * .why = a newer install takes over the lock of an older daemon; a string compare would read
 *        `1.10.0` as older than `1.9.0`
 * .note = a part that is not a number (a prerelease tag) reads as 0, so `1.2.0-rc` equals `1.2.0`;
 *         a prerelease never triggers a takeover by itself
 */
const asVersionOrder = (input: { a: string; b: string }): number => {
  const partsA = asVersionParts({ version: input.a });
  const partsB = asVersionParts({ version: input.b });
  const size = Math.max(partsA.length, partsB.length);
  const diffs = Array.from(
    { length: size },
    (_, index) => (partsA[index] ?? 0) - (partsB[index] ?? 0),
  );
  return diffs.find((diff) => diff !== 0) ?? 0;
};

/**
 * .what = the numeric parts of a dotted version, prerelease tag cut off; a non-number part is 0
 * .why = a part-by-part compare needs numbers, since a string compare reads 10 as older than 9
 */
const asVersionParts = (input: { version: string }): number[] =>
  input.version
    .split('-')[0]!
    .split('.')
    .map((part) => (/^\d+$/.test(part) ? Number(part) : 0));
