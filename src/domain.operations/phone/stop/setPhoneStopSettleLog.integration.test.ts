import { promises as fs } from 'fs';
import { genTempDir, given, then, useThen, when } from 'test-fns';

import { daoPhoneDaemon } from '@src/access/daos/daoPhoneDaemon';

import { setPhoneStopSettleLog } from './setPhoneStopSettleLog';

/**
 * .what = a log that keeps each line, so a test can read what the stop said
 */
const genLog = () => {
  const logs: string[] = [];
  return { logs, context: { log: (line: string) => logs.push(line) } };
};

const LINES = [
  'the mirror to phone://grove=bert-laptop/tree=notebook/clone=director was not carried',
  'the sender tree svc-coachbook is not on this grove',
];

describe('setPhoneStopSettleLog', () => {
  given('[case1] a tree whose phone log can be written', () => {
    when('[t0] the settle lines are logged', () => {
      const result = useThen('it writes them to the phone log', async () => {
        const treeDir = genTempDir({ slug: 'phone-stop-settle-log-case1' });
        const { logs, context } = genLog();
        await setPhoneStopSettleLog({ treeDir, lines: LINES }, context);
        const text = await fs.readFile(
          daoPhoneDaemon.getOneLogPath({ treeDir }),
          'utf8',
        );
        return { logs, text };
      });

      then('each line lands in the phone log, marked as the stop', () => {
        LINES.forEach((line) => expect(result.text).toContain(`] ${line}`));
        expect(result.text).toContain(`[stop ${process.pid}]`);
      });

      then('the log of the stop stays clear', () => {
        expect(result.logs).toEqual([]);
      });
    });
  });

  given(
    '[case2] a tree whose phone log path is a dir, so the write faults',
    () => {
      when('[t0] the settle lines are logged', () => {
        const result = useThen('it falls back to the stop log', async () => {
          const treeDir = genTempDir({ slug: 'phone-stop-settle-log-case2' });
          await fs.mkdir(daoPhoneDaemon.getOneLogPath({ treeDir }), {
            recursive: true,
          });
          const { logs, context } = genLog();
          await setPhoneStopSettleLog({ treeDir, lines: LINES }, context);
          return { logs };
        });

        then('the fault is named, with its cause', () => {
          expect(result.logs[0]).toContain(
            '💥 MalfunctionError: the phone log write failed (EISDIR',
          );
        });

        then(
          'every settle line still reaches the stop log, none hidden',
          () => {
            expect(result.logs.slice(1)).toEqual(LINES);
          },
        );
      });
    },
  );

  given('[case3] a settle with naught to say', () => {
    when('[t0] the settle lines are logged', () => {
      const result = useThen('it writes naught', async () => {
        const treeDir = genTempDir({ slug: 'phone-stop-settle-log-case3' });
        const { logs, context } = genLog();
        await setPhoneStopSettleLog({ treeDir, lines: [] }, context);
        const isLogAbsent = await fs
          .stat(daoPhoneDaemon.getOneLogPath({ treeDir }))
          .then(() => false)
          .catch(() => true);
        return { logs, isLogAbsent };
      });

      then('no log file is made and the stop log stays clear', () => {
        expect(result.isLogAbsent).toEqual(true);
        expect(result.logs).toEqual([]);
      });
    });
  });
});
