import { type IsoDuration, sleep } from 'iso-time';

import { isPidAlive } from '@src/infra/process/isPidAlive';

import { getOnePollCount } from './getOnePollCount';

const EXIT_POLL: IsoDuration = { milliseconds: 200 };

/**
 * .what = waits up to a bound for a pid to exit; true once it is gone, or when no pid is known
 * .why = a stop or a takeover must know the old daemon is gone before it frees the lock, or two
 *        daemons could serve one grove
 */
export const isPidExitedWithin = async (input: {
  pid: number | null;
  wait: IsoDuration;
}): Promise<boolean> => {
  if (input.pid === null) return true;
  const polls = getOnePollCount({ wait: input.wait, poll: EXIT_POLL });
  for (const _poll of Array.from({ length: polls })) {
    if (!isPidAlive({ pid: input.pid })) return true;
    await sleep(EXIT_POLL);
  }
  return !isPidAlive({ pid: input.pid });
};
