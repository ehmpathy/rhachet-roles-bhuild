import { daoPhoneStopLedger } from '@src/access/daos/daoPhoneStopLedger';

import { asPhoneErrorHeadline } from '../error/asPhoneErrorHeadline';
import { isErrorOfAnyRealm } from '../error/isErrorOfAnyRealm';

/**
 * .what = the keys a stop already named this session, so it does not name them again
 * .why = the ledger only spares a seat a repeat; the notice is what tells it. so a ledger read
 *        that faults is named on the log and reads as empty: the worst case is one repeat,
 *        never a text hidden. the twin of `setPhoneStopLedgerNamed`
 * .note = no session → naught to key on, so naught was named
 */
export const getPhoneStopLedgerNamed = async (
  input: { treeDir: string; session: string | null },
  context: { log: (line: string) => void },
): Promise<string[]> => {
  if (!input.session) return [];
  return await daoPhoneStopLedger
    .getAll({ treeDir: input.treeDir, session: input.session })
    .catch((error: unknown) => {
      if (!isErrorOfAnyRealm(error)) throw error;
      context.log(
        `💥 MalfunctionError: the stop ledger read failed (${asPhoneErrorHeadline({ error })}); this stop may name again what it named before`,
      );
      return [];
    });
};
