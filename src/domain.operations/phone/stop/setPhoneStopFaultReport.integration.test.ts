import { promises as fs } from 'fs';
import { join } from 'path';
import { genTempDir, given, then, useBeforeAll, useThen, when } from 'test-fns';

import { daoPhoneMailbox } from '@src/access/daos/daoPhoneMailbox';
import { PhoneTextRecord } from '@src/domain.objects/phone/PhoneTextRecord';

import { setPhoneStopFaultReport } from './setPhoneStopFaultReport';

const TREE_NAME = 'svc-lessons.beav.feat-book-a-lesson';

/**
 * .what = a log that keeps each line, so a test can read what the report named
 */
const genLog = () => {
  const logs: string[] = [];
  return { logs, context: { log: (line: string) => logs.push(line) } };
};

/**
 * .what = seeds one QUEUED `in` text into a seat's mailbox
 */
const genTextQueued = async (input: {
  treeDir: string;
  seat: string;
  uuid: string;
  from: string;
}): Promise<void> => {
  await daoPhoneMailbox.gen({
    treeDir: input.treeDir,
    clone: input.seat,
    record: new PhoneTextRecord({
      uuid: input.uuid,
      way: 'in',
      group: null,
      re: null,
      from: `phone://grove=bert-laptop/tree=notebook/clone=${input.from}`,
      to: `phone://grove=bert-laptop/tree=${TREE_NAME}/clone=${input.seat}`,
      what: 'is the swell report up?',
      status: 'QUEUED',
      reason: null,
    }),
  });
};

describe('setPhoneStopFaultReport', () => {
  given('[case1] a tree with no queued text', () => {
    when('[t0] the stop hook faults', () => {
      const result = useThen('it reports', async () => {
        const treeDir = genTempDir({ slug: 'phone-stop-fault-case1' });
        return setPhoneStopFaultReport(
          {
            treeDir,
            line: 'EACCES: permission denied',
            session: 'session-a',
            isStopAgain: false,
          },
          genLog().context,
        );
      });

      then('a fault with naught to hide stays silent', () => {
        expect(result.notice).toEqual(null);
      });
    });
  });

  given('[case2] a tree with queued texts at two seats', () => {
    const scene = useBeforeAll(async () => {
      const treeDir = genTempDir({ slug: 'phone-stop-fault-case2' });
      await genTextQueued({
        treeDir,
        seat: 'mechanic',
        uuid: '7f3e9a02-0000-4000-8000-000000000001',
        from: 'director',
      });
      await genTextQueued({
        treeDir,
        seat: 'mechanic',
        uuid: '7f3e9a02-0000-4000-8000-000000000002',
        from: 'foreman',
      });
      await genTextQueued({
        treeDir,
        seat: 'foreman',
        uuid: '7f3e9a02-0000-4000-8000-000000000003',
        from: 'director',
      });
      return { treeDir };
    });

    when('[t0] the stop hook faults, a first stop in its session', () => {
      const result = useThen('it reports', async () =>
        setPhoneStopFaultReport(
          {
            treeDir: scene.treeDir,
            line: 'EACCES: permission denied',
            session: 'session-b',
            isStopAgain: false,
          },
          genLog().context,
        ),
      );

      then(
        'it names how many wait, the fault, and each seat with its senders',
        () => {
          expect(result.notice).toContain(
            '🦫📬 3 texts wait in this tree, unsaid at your stop',
          );
          expect(result.notice).toContain(
            'why: the stop hook faulted (EACCES: permission denied), so it told you naught',
          );
          expect(result.notice).toContain(
            'mechanic: 2, from director (1), foreman (1)',
          );
          expect(result.notice).toContain('foreman: 1, from director (1)');
        },
      );

      then('it shows counts and senders, never the words', () => {
        expect(result.notice).not.toContain('swell report');
      });

      then(
        'the fault notice, as assembled with real dirs, matches its snapshot',
        () => {
          expect(result.notice).not.toEqual(null);
          expect(
            result.notice?.split(scene.treeDir).join('$TREE_DIR'),
          ).toMatchSnapshot();
        },
      );
    });

    when('[t1] the same fault, the next stop of the same session', () => {
      const result = useThen('it reports', async () =>
        setPhoneStopFaultReport(
          {
            treeDir: scene.treeDir,
            line: 'EACCES: permission denied',
            session: 'session-b',
            isStopAgain: false,
          },
          genLog().context,
        ),
      );

      then('it is silent: each text was already named for this reason', () => {
        expect(result.notice).toEqual(null);
      });
    });

    when('[t2] the same fault, a stop claude already blocked', () => {
      const result = useThen('it reports', async () =>
        setPhoneStopFaultReport(
          {
            treeDir: scene.treeDir,
            line: 'EACCES: permission denied',
            session: 'session-c',
            isStopAgain: true,
          },
          genLog().context,
        ),
      );

      then('it never blocks that stop again', () => {
        expect(result.notice).toEqual(null);
      });
    });

    when('[t3] the same fault, a stop with no session', () => {
      const first = useThen('it reports once', async () =>
        setPhoneStopFaultReport(
          {
            treeDir: scene.treeDir,
            line: 'EACCES: permission denied',
            session: null,
            isStopAgain: false,
          },
          genLog().context,
        ),
      );
      const again = useThen('it reports again', async () =>
        setPhoneStopFaultReport(
          {
            treeDir: scene.treeDir,
            line: 'EACCES: permission denied',
            session: null,
            isStopAgain: false,
          },
          genLog().context,
        ),
      );

      then('with no ledger key, each stop names it: the safe miss', () => {
        expect(first.notice).toContain('3 texts wait in this tree');
        expect(again.notice).toContain('3 texts wait in this tree');
      });
    });
  });

  given(
    '[case3] a tree with a queued text, whose stop ledger can not be written',
    () => {
      when('[t0] the stop hook faults', () => {
        const result = useThen('it reports', async () => {
          const treeDir = genTempDir({ slug: 'phone-stop-fault-case3' });
          await genTextQueued({
            treeDir,
            seat: 'mechanic',
            uuid: '7f3e9a02-0000-4000-8000-000000000004',
            from: 'director',
          });

          // the ledger dir reads, but refuses a write
          const dirLedger = join(
            treeDir,
            '.agent/.cache/repo=bhuild/role=dispatcher/skill=phone.notifications',
          );
          await fs.mkdir(dirLedger, { recursive: true });
          await fs.chmod(dirLedger, 0o555);

          const { logs, context } = genLog();
          const report = await setPhoneStopFaultReport(
            {
              treeDir,
              line: 'EACCES: permission denied',
              session: 'session-d',
              isStopAgain: false,
            },
            context,
          );
          await fs.chmod(dirLedger, 0o755);
          return { report, logs };
        });

        then('the notice still names the text that waits', () => {
          expect(result.report.notice).toContain(
            '🦫📬 1 text waits in this tree, unsaid at your stop',
          );
        });

        then('the ledger fault is named, never hidden', () => {
          expect(result.logs.join('\n')).toContain(
            '💥 MalfunctionError: the stop ledger write failed',
          );
        });
      });
    },
  );

  given(
    '[case4] a tree with a queued text, whose stop ledger can not be read',
    () => {
      when('[t0] the stop hook faults', () => {
        const result = useThen('it reports', async () => {
          const treeDir = genTempDir({ slug: 'phone-stop-fault-case4' });
          await genTextQueued({
            treeDir,
            seat: 'mechanic',
            uuid: '7f3e9a02-0000-4000-8000-000000000005',
            from: 'director',
          });

          // the session's ledger path is a dir, so its read faults with EISDIR
          await fs.mkdir(
            join(
              treeDir,
              '.agent/.cache/repo=bhuild/role=dispatcher/skill=phone.notifications/session=session-e.json',
            ),
            { recursive: true },
          );

          const { logs, context } = genLog();
          const report = await setPhoneStopFaultReport(
            {
              treeDir,
              line: 'EACCES: permission denied',
              session: 'session-e',
              isStopAgain: false,
            },
            context,
          );
          return { report, logs };
        });

        then('the notice still names the text that waits', () => {
          expect(result.report.notice).toContain(
            '🦫📬 1 text waits in this tree, unsaid at your stop',
          );
        });

        then('the ledger read fault is named, never hidden', () => {
          expect(result.logs.join('\n')).toContain(
            '💥 MalfunctionError: the stop ledger read failed',
          );
        });
      });
    },
  );
});
