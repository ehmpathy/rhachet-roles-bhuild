import { type IsoDuration, sleep } from 'iso-time';

import { isPidAlive } from '@src/infra/process/isPidAlive';

import { getOnePollCount } from './getOnePollCount';

const EXIT_POLL: IsoDuration = { milliseconds: 200 };

/**
 * .what = waits up to a bound for a pid to exit; true once it is gone, or when no pid is known
 * .why = a stop signal is a request; the lock is released only once its owner is gone, so a second
 *        owner never starts beside one still mid-work
 * .note = deliberate mutation: the poll counter is local to this bounded wait
 */
export const isPidExitedWithin = async (input: {
  pid: number | null;
  wait: IsoDuration;
}): Promise<boolean> => {
  if (input.pid === null) return true;
  const polls = getOnePollCount({ wait: input.wait, poll: EXIT_POLL });
  for (let poll = 0; poll < polls; poll++) {
    if (!isPidAlive({ pid: input.pid })) return true;
    await sleep(EXIT_POLL);
  }
  return !isPidAlive({ pid: input.pid });
};
