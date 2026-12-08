import { daoPhoneMailbox } from '@src/access/daos/daoPhoneMailbox';

import { asPhoneTextsUnsaidAtStop } from '../render/asPhoneTextsUnsaidAtStop';
import { getAllPhoneSeatsQueued } from '../text/getAllPhoneSeatsQueued';
import { asPhoneStopLedgerKeys } from './asPhoneStopLedgerKeys';
import { asPhoneStopNoticeFresh } from './asPhoneStopNoticeFresh';
import { getPhoneStopLedgerNamed } from './getPhoneStopLedgerNamed';
import { setPhoneStopLedgerNamed } from './setPhoneStopLedgerNamed';

/**
 * .what = names, once per session, the texts that wait in a tree whose stop hook faulted;
 *         returns what the hook prints, or null for silence
 * .why = a fault that ends the stop quiet hides every text that waits; an exit-0 line is dropped
 *        by the hook dispatcher, so a fault with texts in the tree must block once and say so
 * .note = no texts queued in the tree → null: a fault with naught to hide stays silent
 */
export const setPhoneStopFaultReport = async (
  input: {
    treeDir: string;
    line: string;
    session: string | null;
    isStopAgain: boolean;
  },
  context: { log: (line: string) => void },
): Promise<{ notice: string | null }> => {
  // find what waits, from a read that needs no roster
  const seats = await getAllPhoneSeatsQueued({ treeDir: input.treeDir });

  // keep only what this session has not yet been told
  const fresh = asPhoneStopNoticeFresh({
    seats,
    unreadable: [],
    reason: 'fault',
    named: await getPhoneStopLedgerNamed(
      { treeDir: input.treeDir, session: input.session },
      context,
    ),
    isStopAgain: input.isStopAgain,
  });
  if (fresh.seats.length === 0) return { notice: null };

  // remember it, then say it; a ledger fault never drops the notice
  await setPhoneStopLedgerNamed(
    {
      treeDir: input.treeDir,
      session: input.session,
      keys: asPhoneStopLedgerKeys({
        seats: fresh.seats,
        unreadable: [],
        reason: 'fault',
      }),
    },
    context,
  );
  return {
    notice: asPhoneTextsUnsaidAtStop({
      why: { kind: 'fault', line: input.line },
      treeDir: input.treeDir,
      seats: fresh.seats,
      isOrphan: false,
      dirYours: daoPhoneMailbox.getMailboxDir({
        treeDir: input.treeDir,
        clone: '<your seat>',
      }),
    }),
  };
};
