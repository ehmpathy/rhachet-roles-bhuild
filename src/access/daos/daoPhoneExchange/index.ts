import { promises as fs } from 'fs';
import {
  type IsoDuration,
  now,
  toMilliseconds,
  toMillisecondsSinceEpoch,
} from 'iso-time';
import { join } from 'path';

import { asErrorCode } from '@src/infra/errors/asErrorCode';
import { delFileIfUnchanged } from '@src/infra/fs/delFileIfUnchanged';
import { genFileExclusive } from '@src/infra/fs/genFileExclusive';
import { isPidAlive } from '@src/infra/process/isPidAlive';

/**
 * .what = the exchange's lock, as read off disk
 * .why = one exchange per laptop (i004); the lock names its pid, so `phone.daemon set` can find it
 *        and poke its reconcile (F23). a lock whose pid is dead is stale, and the next start
 *        reclaims it
 */
export interface PhoneExchangeLock {
  path: string;
  pid: number | null;
  status: 'LIVE' | 'STALE';
}

/**
 * .what = how long a lock with no pid yet still reads LIVE: the gap between create and pid write
 */
const LOCK_YOUNG: IsoDuration = { seconds: 10 };

const getLockPath = (input: { exchangeDir: string }): string =>
  join(input.exchangeDir, 'exchange.lock');

/**
 * .what = the path of the exchange's log
 */
const getOneLogPath = (input: { exchangeDir: string }): string =>
  join(input.exchangeDir, 'exchange.log');

/**
 * .what = reads the exchange's lock; null when no lock exists
 */
const getOne = async (input: {
  exchangeDir: string;
}): Promise<PhoneExchangeLock | null> => {
  const path = getLockPath(input);
  const found = await Promise.all([
    fs.readFile(path, 'utf8'),
    fs.stat(path),
  ]).catch((error: unknown) => {
    if (asErrorCode({ error }) === 'ENOENT') return null;
    throw error;
  });
  if (!found) return null;
  const [text, stat] = found;
  const pidToken = /^(\d+)(\s|$)/.exec(text)?.[1];
  const pid = pidToken ? Number(pidToken) : null;
  if (pid === null)
    return {
      path,
      pid,
      status:
        toMillisecondsSinceEpoch(now()) - stat.mtimeMs <
        toMilliseconds(LOCK_YOUNG)
          ? 'LIVE'
          : 'STALE',
    };
  return { path, pid, status: isPidAlive({ pid }) ? 'LIVE' : 'STALE' };
};

/**
 * .what = claims the lock for this process; false when a live exchange owns it
 * .why = an exclusive create, so two starts at once leave one exchange; a stale lock is removed
 *        only if it still has the bytes read, so a reclaimer that lost the race never removes
 *        the winner's fresh lock
 */
const gen = async (input: {
  exchangeDir: string;
  pid: number;
}): Promise<boolean> => {
  await fs.mkdir(input.exchangeDir, { recursive: true });
  const path = getLockPath(input);

  // a live lock keeps its owner
  const lock = await getOne(input);
  if (lock?.status === 'LIVE') return false;

  // reclaim a stale lock: remove it only if it is still the one read
  if (lock?.status === 'STALE') {
    const bytesStale = await fs
      .readFile(path, 'utf8')
      .catch((error: unknown) => {
        if (asErrorCode({ error }) === 'ENOENT') return null;
        throw error;
      });
    const isStaleLost =
      bytesStale !== null &&
      !(await delFileIfUnchanged({ path, bytesExpected: bytesStale }));
    if (isStaleLost) return false;
  }
  return genFileExclusive({ path, bytes: `${input.pid}\n` });
};

/**
 * .what = releases the lock, only if this pid owns it
 */
const del = async (input: {
  exchangeDir: string;
  pid: number;
}): Promise<void> => {
  const lock = await getOne(input);
  if (!lock || lock.pid !== input.pid) return;
  await fs.rm(lock.path, { force: true });
};

/**
 * .what = appends one line to the exchange's log
 */
const setLogLine = async (input: {
  exchangeDir: string;
  line: string;
}): Promise<void> => {
  await fs.mkdir(input.exchangeDir, { recursive: true });
  await fs.appendFile(getOneLogPath(input), `${input.line}\n`);
};

export const daoPhoneExchange = { getOne, gen, del, setLogLine, getOneLogPath };
