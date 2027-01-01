import type { PhoneDaemonLock } from '@src/access/daos/daoPhoneDaemon';
import type { PhoneExchangeLock } from '@src/access/daos/daoPhoneExchange';

import { isPhoneExchangeLockLive } from '../exchange/isPhoneExchangeLockLive';
import { asPhoneOutput } from './asPhoneOutput';
import { asPhoneTetherNodes } from './asPhoneTetherNodes';

/**
 * .what = the `phone.daemon get` output: whether the tree's daemon swims, its pid, its log, and
 *         whether this laptop's exchange runs
 * .why = the exchange is the one road a grove's texts take to this laptop; it starts only through
 *        `phone.daemon set`, so after a reboot or a crash this is where a director sees it is down
 */
export const asPhoneDaemonGetOutput = (input: {
  lock: PhoneDaemonLock | null;
  logPath: string;
  exchange: {
    lock: PhoneExchangeLock | null;
    logPath: string;
    tethers: { grove: string; line: string | null }[] | null;
  };
}): string => {
  // each tether, named only while the exchange is live; a down exchange keeps no tether
  const nodesTether = isPhoneExchangeLockLive({ lock: input.exchange.lock })
    ? asPhoneTetherNodes({ tethers: input.exchange.tethers })
    : [];

  // a live daemon names its pid
  if (input.lock?.state === 'LIVE')
    return asPhoneOutput({
      vibe: 'the daemon swims',
      root: 'phone.daemon',
      nodes: [
        { text: 'state: LIVE' },
        { text: `pid: ${input.lock.pid ?? 'unknown'}` },
        { text: `log: ${input.logPath}` },
        { text: asExchangeLine(input.exchange) },
        ...nodesTether,
      ],
    });

  // else it rests, and the start command is named
  return asPhoneOutput({
    vibe: 'the daemon rests',
    root: 'phone.daemon',
    nodes: [
      { text: 'state: DOWN' },
      { text: 'start it: rhx phone.daemon set' },
      { text: `log: ${input.logPath}` },
      { text: asExchangeLine(input.exchange) },
      ...nodesTether,
    ],
  });
};

/**
 * .what = the one line that names this laptop's exchange: live with its pid and log, or down with
 *         the start command
 * .note = a grove whose forest names no other grove owes no exchange, so the down line names when
 *         the start applies rather than calls the absence a fault
 */
const asExchangeLine = (exchange: {
  lock: PhoneExchangeLock | null;
  logPath: string;
}): string => {
  const seen = { lock: exchange.lock };
  if (isPhoneExchangeLockLive(seen))
    return `exchange: LIVE, pid ${seen.lock.pid}; log: ${exchange.logPath}`;
  return 'exchange: DOWN; where the forest names a grove, start it: rhx phone.daemon set';
};
