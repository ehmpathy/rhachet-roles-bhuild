import type { PhoneDaemonLock } from '@src/access/daos/daoPhoneDaemon';

import { asPhoneOutput } from './asPhoneOutput';
import { asPhoneTetherNodes } from './asPhoneTetherNodes';
import { asPhoneTreeLines } from './asPhoneTreeLines';

/**
 * .what = the `phone.daemon set` output, per what was observed
 * .why = FOUND and STARTED name the live pid; UNCONFIRMED is a malfunction the system must fix
 *        (a daemon was spawned, yet no live lock showed), so it reads the way every phone
 *        refusal reads — the 🦫 vibe, a blank line, then the qualified `💥 MalfunctionError:`
 *        header and its tree — and names the log that holds the why. the vibe is the vision's
 *        rendered sample word for word; the header is the text the first snapshot locked
 */
export const asPhoneDaemonSetOutput = (input: {
  lock: PhoneDaemonLock | null;
  outcome: 'FOUND' | 'STARTED' | 'UNCONFIRMED';
  logPath: string;
  exchange: PhoneExchangeSeen;
}): string => {
  // no live lock showed: a malfunction, with the log that holds the why
  if (input.outcome === 'UNCONFIRMED')
    return [
      '🦫 bummer, the daemon did not surface',
      '',
      '💥 MalfunctionError: the daemon did not surface',
      ...asPhoneTreeLines({
        nodes: [
          { text: 'state: DOWN' },
          { text: 'no lock was seen LIVE within the wait' },
          { text: `read why in its log: ${input.logPath}` },
          { text: asExchangeLine(input.exchange) },
          { text: 'then try again: rhx phone.daemon set' },
        ],
      }),
    ].join('\n');

  // a live daemon, yet the exchange spawned never showed a live lock: a malfunction too
  if (input.exchange.outcome === 'UNCONFIRMED')
    return [
      '🦫 bummer, the exchange did not surface',
      '',
      '💥 MalfunctionError: the exchange did not surface',
      ...asPhoneTreeLines({
        nodes: [
          { text: `daemon: LIVE, pid ${input.lock?.pid ?? 'unknown'}` },
          { text: 'exchange: no lock was seen LIVE within the wait' },
          { text: `read why in its log: ${input.exchange.logPath}` },
          { text: 'then try again: rhx phone.daemon set' },
        ],
      }),
    ].join('\n');

  // a live daemon, found or just started
  return asPhoneOutput({
    vibe: VIBE_OF_SET[input.outcome],
    root: 'phone.daemon set',
    nodes: [
      { text: 'state: LIVE' },
      { text: `pid: ${input.lock?.pid ?? 'unknown'}` },
      { text: `log: ${input.logPath}` },
      { text: asExchangeLine(input.exchange) },
      ...asPhoneTetherNodes({ tethers: input.exchange.tethers }),
    ],
  });
};

/**
 * .what = what `phone.daemon set` saw of this laptop's exchange (F24)
 */
export type PhoneExchangeSeen = {
  outcome: 'RECONCILED' | 'NONE' | 'STARTED' | 'UNCONFIRMED';
  pid: number | null;
  logPath: string;
  unreadable: string[];
  tethers: { grove: string; line: string | null }[] | null;
};

/**
 * .what = the one line that names the exchange: live and its pid, none owed, or not surfaced
 * .note = a NONE whose forest has records it could not read names them and their cure, so it is
 *         never read as a forest with no grove
 */
const asExchangeLine = (exchange: PhoneExchangeSeen): string => {
  if (exchange.outcome === 'NONE' && exchange.unreadable.length > 0)
    return `exchange: none; the forest names no grove it can read; unreadable: ${exchange.unreadable.join(', ')}; re-register each, then: rhx phone.daemon set`;
  if (exchange.outcome === 'NONE')
    return 'exchange: none; the forest names no grove to reach';
  if (exchange.outcome === 'UNCONFIRMED')
    return `exchange: did not surface; read why in its log: ${exchange.logPath}`;
  const pid = exchange.pid ?? 'unknown';
  if (exchange.outcome === 'STARTED')
    return `exchange: LIVE, pid ${pid}; started, it tethers each grove in the forest; see each tether open: rhx phone.daemon get`;
  return `exchange: LIVE, pid ${pid}; told to reconcile its tethers with the forest`;
};

const VIBE_OF_SET = {
  FOUND: 'the daemon already swims',
  STARTED: 'the daemon dives in',
} as const;
