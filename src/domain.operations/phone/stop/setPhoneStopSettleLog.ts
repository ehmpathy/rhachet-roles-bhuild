import { daoPhoneDaemon } from '@src/access/daos/daoPhoneDaemon';

import { asPhoneErrorHeadline } from '../error/asPhoneErrorHeadline';
import { isErrorOfAnyRealm } from '../error/isErrorOfAnyRealm';

/**
 * .what = writes lines the stop can not hand its seat into the tree's phone log
 * .why = the settle logs about the sender's copy (a mirror not carried, a tree not here); the
 *        seat can not act on those, and on the stop's stderr they would sit above the notice it
 *        must read. a double fault of the hook exits 0, whose stderr no reader sees. the phone
 *        log is where the daemon already writes such lines
 * .note = a log write that faults puts the lines back on the stop's own log, so none is hidden
 */
export const setPhoneStopSettleLog = async (
  input: { treeDir: string; lines: string[] },
  context: { log: (line: string) => void },
): Promise<void> => {
  if (input.lines.length === 0) return;
  await daoPhoneDaemon
    .setLogLine({
      treeDir: input.treeDir,
      line: input.lines
        .map((line) => `[stop ${process.pid}] ${line}`)
        .join('\n'),
    })
    .catch((error: unknown) => {
      if (!isErrorOfAnyRealm(error)) throw error;
      context.log(
        `💥 MalfunctionError: the phone log write failed (${asPhoneErrorHeadline({ error })}); the settle said:`,
      );
      input.lines.forEach((line) => context.log(line));
    });
};
