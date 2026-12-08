import { randomUUID } from 'crypto';
import { promises as fs } from 'fs';
import { join } from 'path';
import { z } from 'zod';

import { genPhoneCacheDir } from '../genPhoneCacheDir';
import { getOnePhoneCacheDir } from '../getOnePhoneCacheDir';

/**
 * .what = the dir every session's stop ledger lives in
 */
const getLedgerDir = (input: { treeDir: string }): string =>
  join(getOnePhoneCacheDir(input), 'skill=phone.notifications');

/**
 * .what = a session id cut to letters, digits, `_` and `-`; each other character becomes `_`
 * .why = the id comes from claude's Stop payload; a file name built from it must never contain a
 *        `/` or a `..`, so it can never leave its dir
 */
const asLedgerSessionName = (input: { session: string }): string =>
  input.session.replace(/[^A-Za-z0-9_-]/g, '_');

/**
 * .what = the file one session's ledger lives in
 */
const getLedgerPath = (input: { treeDir: string; session: string }): string =>
  join(getLedgerDir(input), `session=${asLedgerSessionName(input)}.json`);

/**
 * .what = the union of the keys a ledger has and the keys a stop adds, each once, in sort order
 * .why = a sorted, unique list makes a re-run of the same stop write the same bytes
 */
const asLedgerKeysMerged = (input: {
  extant: string[];
  keys: string[];
}): string[] => [...new Set([...input.extant, ...input.keys])].sort();

const schemaOfLedger = z.object({ named: z.array(z.string()) });

/**
 * .what = every (text, reason) key the stop hook already named unsaid in one session
 * .why = a why-not costs the seat a turn; the same one, for the same texts, is named once per
 *        session, so a seat whose stop can not be cured from inside the turn is never trapped
 * .note = an absent or unparseable ledger reads as empty: the worst case is one extra notice
 */
const getAll = async (input: {
  treeDir: string;
  session: string;
}): Promise<string[]> => {
  const text = await fs
    .readFile(getLedgerPath(input), 'utf8')
    .catch((error: NodeJS.ErrnoException) => {
      if (error.code === 'ENOENT') return null;
      throw error;
    });
  if (text === null) return [];
  const parsed = schemaOfLedger.safeParse(
    ((): unknown => {
      try {
        return JSON.parse(text);
      } catch (error) {
        // a ledger that is not json reads as empty; any other fault is real
        if (error instanceof SyntaxError) return null;
        throw error;
      }
    })(),
  );
  return parsed.success ? parsed.data.named : [];
};

/**
 * .what = adds keys to one session's ledger; a key already there is kept once
 * .why = idempotent: a re-run of the same stop converges to the same ledger
 * .note = a read, a merge, then an atomic rename; two stops of one session at the same instant
 *         may each drop the other's keys. a session stops one at a time, and the worst case is
 *         one why-not named twice, never a text hidden, so no lock is taken
 */
const gen = async (input: {
  treeDir: string;
  session: string;
  keys: string[];
}): Promise<void> => {
  if (input.keys.length === 0) return;
  const extant = await getAll(input);
  const named = asLedgerKeysMerged({ extant, keys: input.keys });
  await genPhoneCacheDir({ treeDir: input.treeDir });
  await fs.mkdir(getLedgerDir(input), { recursive: true });
  const path = getLedgerPath(input);
  // a temp per write, so two writes in one process never share one
  const temp = `${path}.tmp.${process.pid}.${randomUUID()}`;
  await fs.writeFile(temp, `${JSON.stringify({ named }, null, 2)}\n`);
  await fs.rename(temp, path);
};

export const daoPhoneStopLedger = { getAll, gen };
