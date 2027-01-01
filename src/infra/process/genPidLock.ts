import { UnexpectedCodePathError } from 'helpful-errors';

import { delFileIfUnchanged } from '@src/infra/fs/delFileIfUnchanged';
import { genFileExclusive } from '@src/infra/fs/genFileExclusive';

import { getOnePidLock } from './getOnePidLock';
import { getOneProcessStart } from './getOneProcessStart';

/**
 * .what = claims a pid lock file for its caller; false when a live owner has it
 * .why = an exclusive create, so two claims at once leave one owner. a stale lock is removed only if
 *        it still has the bytes read (`delFileIfUnchanged`), so a reclaimer that lost the race never
 *        removes the winner's fresh lock
 * .note = `bytes` must open with the caller's pid, which `getOnePidLock` reads back; the dir must
 *         already exist
 * .note = the lock also records the owner's process start, so a stranger that later reuses the
 *         pid reads as stale, never as the owner (`getOnePidLock`)
 */
export const genPidLock = async (
  input: {
    path: string;
    bytes: string;
  },
  context: { getOnePidLock: typeof getOnePidLock } = { getOnePidLock },
): Promise<boolean> => {
  // a live lock keeps its owner
  const lock = await context.getOnePidLock(input);
  if (lock?.isLive) return false;

  // reclaim a stale lock: remove it only if it still has the very bytes judged stale; a fresh
  // owner's bytes are put back, and the exclusive create below then refuses this caller
  if (lock)
    await delFileIfUnchanged({ path: input.path, bytesExpected: lock.bytes });

  // claim it by an exclusive create, with the owner's process start on its own line
  const pidToken = /^(\d+)(\s|$)/.exec(input.bytes)?.[1];
  if (!pidToken)
    throw new UnexpectedCodePathError('pid lock bytes must open with a pid', {
      path: input.path,
    });
  const started = getOneProcessStart({ pid: Number(pidToken) });
  const bytesClaim = started
    ? `${input.bytes.replace(/\n?$/, '\n')}started: ${started}\n`
    : input.bytes;
  return genFileExclusive({ path: input.path, bytes: bytesClaim });
};
