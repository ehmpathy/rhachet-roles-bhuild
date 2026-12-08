import { daoPhoneMailbox } from '@src/access/daos/daoPhoneMailbox';

import { asPhoneAddressString } from '../address/asPhoneAddressString';
import { getOnePhoneDaemonLiveness } from '../daemon/getOnePhoneDaemonLiveness';
import type { PhoneContext } from '../PhoneContext';
import { asPhoneTextsToldAtStop } from '../render/asPhoneTextsToldAtStop';
import { asPhoneTextsUnsaidAtStop } from '../render/asPhoneTextsUnsaidAtStop';
import { getOnePhoneSelfAtStop } from '../self/getOnePhoneSelfAtStop';
import { getAllPhoneSeatsQueued } from '../text/getAllPhoneSeatsQueued';
import { setPhoneTextsToldAtStop } from '../text/setPhoneTextsToldAtStop';
import { getOnePhoneTreeBundle } from '../tree/getOnePhoneTreeBundle';
import { asPhoneSeatsUnsaidAtStop } from './asPhoneSeatsUnsaidAtStop';
import { asPhoneStopLedgerKeys } from './asPhoneStopLedgerKeys';
import { asPhoneStopNoticeFresh } from './asPhoneStopNoticeFresh';
import { asPhoneStopUnsaidWhy } from './asPhoneStopUnsaidWhy';
import { getPhoneStopLedgerNamed } from './getPhoneStopLedgerNamed';
import { isPhoneStopOwnBlockOwed } from './isPhoneStopOwnBlockOwed';
import { setPhoneStopLedgerNamed } from './setPhoneStopLedgerNamed';
import { setPhoneStopSettleLog } from './setPhoneStopSettleLog';

/**
 * .what = at a stop, tells the seat each text queued for it, or names each one it could not tell
 *         and why; returns what the stop hook prints, or null for a silent stop
 * .why = a stop that ends quiet must prove no text waits on the seat. every QUEUED `in` text is
 *        told, named unsaid with a reason, or left to a live daemon say this instant
 *
 * .note = a why-not is named once per (text, reason) per session (`session` from the Stop
 *         payload), and never on a stop claude already blocked (`isStopAgain`), so the hook can
 *         not trap a seat whose cure lies outside the turn
 * .note = the tree's queue is read first: where no seat has aught queued, the stop returns
 *         silent before the roster read, so a slow roster never stalls a stop with naught to say
 * .note = every read runs before the settle, and only pure renders and the ledger write run
 *         after it: a text settled DELIVERED must reach the notice, since no later stop can name
 *         it. the settle never throws on a fault, and a ledger read or write that faults is
 *         named and the notice still returns
 */
export const setPhoneStopReport = async (
  input: {
    serial: string | null;
    treeDir: string;
    session: string | null;
    isStopAgain: boolean;
  },
  context: PhoneContext & { log: (line: string) => void },
): Promise<{ notice: string | null }> => {
  // naught waits at any seat of the tree: the stop is silent, and never waits on the roster
  const seatsQueued = await getAllPhoneSeatsQueued({ treeDir: input.treeDir });
  if (seatsQueued.length === 0) return { notice: null };

  // find the seat this stop runs as, or why it has none
  const seat = await getOnePhoneSelfAtStop(
    { serial: input.serial, treeDir: input.treeDir },
    context,
  );

  // find the texts that wait in the tree at seats this stop could not tell, and why
  const seatsUnsaid = asPhoneSeatsUnsaidAtStop({
    seats: seat.kind === 'named' ? [] : seatsQueued,
    seat,
  });
  const bundle =
    seat.kind === 'slugless' && seatsUnsaid.length > 0
      ? await getOnePhoneTreeBundle({ treeDir: input.treeDir })
      : null;
  const why = asPhoneStopUnsaidWhy({ seat, bundle });

  // read what this session was already told, and whether the daemon is up, before any settle
  const named = await getPhoneStopLedgerNamed(
    { treeDir: input.treeDir, session: input.session },
    context,
  );
  const daemon =
    seat.kind === 'unnamed'
      ? null
      : await getOnePhoneDaemonLiveness({ treeDir: input.treeDir });

  // tell each text queued for the seat, where the seat is known; its log goes to the phone log
  const linesSettle: string[] = [];
  const settled =
    seat.kind === 'unnamed'
      ? { told: [], inflight: [], faulted: [], unsettled: [], unreadable: [] }
      : await setPhoneTextsToldAtStop(
          { self: seat.self },
          { ...context, log: (line: string) => linesSettle.push(line) },
        );
  await setPhoneStopSettleLog(
    { treeDir: input.treeDir, lines: linesSettle },
    context,
  );

  // keep only what this session has not yet been told
  const reason = why?.kind ?? 'none';
  const fresh = asPhoneStopNoticeFresh({
    seats: seatsUnsaid,
    unreadable: settled.unreadable,
    reason,
    named,
    isStopAgain: input.isStopAgain,
  });

  // a block for the texts that wait elsewhere, where any are new to this session
  const blockUnsaid =
    why && fresh.seats.length > 0
      ? asPhoneTextsUnsaidAtStop({
          why,
          treeDir: input.treeDir,
          seats: fresh.seats,
          isOrphan: seat.roster !== null,
          dirYours: daoPhoneMailbox.getMailboxDir({
            treeDir: input.treeDir,
            clone: '<your seat>',
          }),
        })
      : null;

  // a block for the seat's own mailbox, where it has aught to say
  const isOwnBlockOwed = isPhoneStopOwnBlockOwed({
    countTold: settled.told.length,
    countFaulted: settled.faulted.length,
    countUnsettled: settled.unsettled.length,
    countUnreadable: fresh.unreadable.length,
    countInflight: settled.inflight.length,
    isUnsaidBlock: blockUnsaid !== null,
  });
  const blockOwn =
    isOwnBlockOwed && seat.kind !== 'unnamed' && daemon
      ? asPhoneTextsToldAtStop({
          told: settled.told,
          inflight: settled.inflight,
          faulted: settled.faulted,
          unsettled: settled.unsettled,
          unreadable: fresh.unreadable,
          self: asPhoneAddressString(seat.self.address),
          daemon,
        })
      : null;

  // naught to say: the stop proceeds in silence
  const blocks = [blockOwn, blockUnsaid].filter(
    (block): block is string => block !== null,
  );
  if (blocks.length === 0) return { notice: null };

  // remember what this session was told, so it is not told twice; a fault never drops the notice
  await setPhoneStopLedgerNamed(
    {
      treeDir: input.treeDir,
      session: input.session,
      keys: asPhoneStopLedgerKeys({
        seats: blockUnsaid ? fresh.seats : [],
        unreadable: blockOwn ? fresh.unreadable : [],
        reason,
      }),
    },
    context,
  );
  return { notice: blocks.join('\n\n') };
};
