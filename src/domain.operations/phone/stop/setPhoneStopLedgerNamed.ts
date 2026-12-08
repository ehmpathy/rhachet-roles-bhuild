import { daoPhoneStopLedger } from '@src/access/daos/daoPhoneStopLedger';

import { asPhoneErrorHeadline } from '../error/asPhoneErrorHeadline';
import { isErrorOfAnyRealm } from '../error/isErrorOfAnyRealm';

/**
 * .what = remembers the keys a stop named this session, so the next stop does not name them again
 * .why = the ledger only spares a seat a repeat; the notice is what tells it. so a ledger write
 *        that faults is named on the log and the stop still returns its notice: the worst case
 *        is one repeat, never a text hidden
 * .note = no session → naught to key on, so naught is written
 */
export const setPhoneStopLedgerNamed = async (
  input: { treeDir: string; session: string | null; keys: string[] },
  context: { log: (line: string) => void },
): Promise<void> => {
  if (!input.session) return;
  await daoPhoneStopLedger
    .gen({ treeDir: input.treeDir, session: input.session, keys: input.keys })
    .catch((error: unknown) => {
      if (!isErrorOfAnyRealm(error)) throw error;
      context.log(
        `💥 MalfunctionError: the stop ledger write failed (${asPhoneErrorHeadline({ error })}); the next stop may name these again`,
      );
    });
};
