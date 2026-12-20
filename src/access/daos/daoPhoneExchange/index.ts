import { promises as fs } from 'fs';
import { ConstraintError } from 'helpful-errors';
import { isAbsolute, join } from 'path';

import { genPidLock } from '@src/infra/process/genPidLock';
import { getOnePidLock } from '@src/infra/process/getOnePidLock';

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
 * .what = the exchange dir, refused unless absolute
 * .why = a relative or empty dir resolves against whatever cwd the caller runs in, so the lock and
 *        log would land in a worktree; one check here covers every path this dao builds
 */
const asExchangeDir = (input: { exchangeDir: string }): string => {
  if (!isAbsolute(input.exchangeDir))
    throw new ConstraintError(
      'the phone exchange dir must be an absolute path',
      {
        exchangeDir: input.exchangeDir,
        hint: 'set PHONE_EXCHANGE_DIR to an absolute path, or unset it for the default',
      },
    );
  return input.exchangeDir;
};

const asLockPath = (input: { exchangeDir: string }): string =>
  join(asExchangeDir(input), 'exchange.lock');

/**
 * .what = the path of the exchange's log
 */
const getOneLogPath = (input: { exchangeDir: string }): string =>
  join(asExchangeDir(input), 'exchange.log');

/**
 * .what = reads the exchange's lock; null when no lock exists
 */
const getOne = async (input: {
  exchangeDir: string;
}): Promise<PhoneExchangeLock | null> => {
  const lock = await getOnePidLock({ path: asLockPath(input) });
  if (!lock) return null;
  return {
    path: lock.path,
    pid: lock.pid,
    status: lock.isLive ? 'LIVE' : 'STALE',
  };
};

/**
 * .what = claims the lock for this process; false when a live exchange owns it
 */
const gen = async (input: {
  exchangeDir: string;
  pid: number;
}): Promise<boolean> => {
  await fs.mkdir(asExchangeDir(input), { recursive: true });
  return genPidLock({ path: asLockPath(input), bytes: `${input.pid}\n` });
};

/**
 * .what = releases the lock, only if this pid owns it
 */
const del = async (input: {
  exchangeDir: string;
  pid: number | null;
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
  await fs.mkdir(asExchangeDir(input), { recursive: true });
  await fs.appendFile(getOneLogPath(input), `${input.line}\n`);
};

/**
 * .what = reads the exchange's log whole; empty when no log exists yet
 * .note = only an absent file reads as empty; any other fs fault is thrown, never hidden
 */
const getOneLogText = async (input: { exchangeDir: string }): Promise<string> =>
  fs
    .readFile(getOneLogPath(input), 'utf8')
    .catch((error: NodeJS.ErrnoException) => {
      if (error.code !== 'ENOENT') throw error;
      return '';
    });

export const daoPhoneExchange = {
  getOne,
  gen,
  del,
  setLogLine,
  getOneLogPath,
  getOneLogText,
};
