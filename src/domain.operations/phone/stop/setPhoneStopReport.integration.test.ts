import { promises as fs } from 'fs';
import { MalfunctionError } from 'helpful-errors';
import { join } from 'path';
import { genTempDir, given, then, useThen, when } from 'test-fns';

import { daoPhoneMailbox } from '@src/access/daos/daoPhoneMailbox';
import { PhoneTextRecord } from '@src/domain.objects/phone/PhoneTextRecord';
import type { PhoneTreeClone } from '@src/domain.objects/phone/PhoneTreeClone';

import type { PhoneContext } from '../PhoneContext';
import { setPhoneStopReport } from './setPhoneStopReport';

const GROVE = 'bert-laptop';
const TREE_NAME = 'svc-lessons.beav.feat-book-a-lesson';
const SERIAL_MECHANIC = '9a2d7c11-0000-4000-8000-000000000001';
const SERIAL_SLUGLESS = '4c1e8b27-0000-4000-8000-000000000002';

/**
 * .what = a temp git root with one crew tree
 */
const genTree = async (input: { slug: string }) => {
  const gitRoot = genTempDir({ slug: input.slug });
  const treeDir = join(gitRoot, 'sandpine', '_worktrees', TREE_NAME);
  await fs.mkdir(treeDir, { recursive: true });
  await fs.writeFile(join(treeDir, '.git'), 'gitdir: elsewhere\n');
  return { gitRoot, treeDir };
};

/**
 * .what = seeds one QUEUED `in` text into a seat's mailbox
 */
const genTextQueued = async (input: {
  treeDir: string;
  seat: string;
  uuid: string;
  from: string;
  what: string;
}): Promise<void> => {
  await daoPhoneMailbox.gen({
    treeDir: input.treeDir,
    clone: input.seat,
    record: new PhoneTextRecord({
      uuid: input.uuid,
      way: 'in',
      group: null,
      re: null,
      from: `phone://grove=${GROVE}/tree=notebook/clone=${input.from}`,
      to: `phone://grove=${GROVE}/tree=${TREE_NAME}/clone=${input.seat}`,
      what: input.what,
      status: 'QUEUED',
      reason: null,
    }),
  });
};

/**
 * .what = a phone context over the tree, whose roster read answers or faults by the scene
 * .why = the clone sdk is the one boundary faked; the mailbox, ledger and render run for real
 */
const asContext = (input: {
  gitRoot: string;
  roster: PhoneTreeClone[] | Error;
  logs?: string[];
}): PhoneContext & { log: (line: string) => void } => ({
  gitRoot: input.gitRoot,
  forestDir: join(input.gitRoot, '.git.forest'),
  groveSelf: GROVE,
  sdkClone: {
    getAllClones: async () => {
      if (input.roster instanceof Error) throw input.roster;
      return input.roster;
    },
    say: async () => {
      throw new MalfunctionError('a stop report must not say');
    },
  },
  sdkGrove: {
    call: async () => {
      throw new MalfunctionError('a stop report must not call a grove');
    },
  },
  log: (line: string) => {
    input.logs?.push(line);
  },
});

/**
 * .what = a notice with the temp tree path masked, so the snapshot matches on every run
 */
const asSnapOfNotice = (input: {
  notice: string | null;
  treeDir: string;
}): string => (input.notice ?? '').split(input.treeDir).join('$TREE_DIR');

describe('setPhoneStopReport', () => {
  given('[case1] a named seat with two queued texts', () => {
    when('[t0] the seat stops, then stops again in the same session', () => {
      const result = useThen('the stop tells each text once', async () => {
        const { gitRoot, treeDir } = await genTree({
          slug: 'phone-stop-report-case1',
        });
        await genTextQueued({
          treeDir,
          seat: 'mechanic',
          uuid: '7f3e9a02-0000-4000-8000-000000000001',
          from: 'director',
          what: 'is the swell report up?',
        });
        await genTextQueued({
          treeDir,
          seat: 'mechanic',
          uuid: '7f3e9a02-0000-4000-8000-000000000002',
          from: 'foreman',
          what: 'tide chart is in',
        });
        const context = asContext({
          gitRoot,
          roster: [
            {
              serial: SERIAL_MECHANIC,
              slug: 'mechanic',
              reachState: 'LIVE',
              spawnedAt: null,
            },
          ],
        });
        const input = {
          serial: SERIAL_MECHANIC,
          treeDir,
          session: 'session-case1',
          isStopAgain: false,
        };
        const first = await setPhoneStopReport(input, context);
        const again = await setPhoneStopReport(input, context);
        return { first, again };
      });

      then('the first stop tells both, with their words', () => {
        expect(result.first.notice).toContain(
          '🦫📬 2 texts were queued for you',
        );
        expect(result.first.notice).toContain('is the swell report up?');
        expect(result.first.notice).toContain('tide chart is in');
        expect(result.first.notice).not.toContain('unsaid at your stop');
      });

      then('the next stop has naught to tell', () => {
        expect(result.again.notice).toEqual(null);
      });
    });
  });

  given(
    '[case2] a slugless seat with its own texts, and texts at a seat no live clone owns',
    () => {
      when('[t0] the seat stops, then stops again in the same session', () => {
        const result = useThen(
          'the stop tells its own and names the rest',
          async () => {
            const { gitRoot, treeDir } = await genTree({
              slug: 'phone-stop-report-case2',
            });
            await genTextQueued({
              treeDir,
              seat: SERIAL_SLUGLESS,
              uuid: '7f3e9a02-0000-4000-8000-000000000003',
              from: 'director',
              what: 'board rack is full',
            });
            await genTextQueued({
              treeDir,
              seat: 'mechanic',
              uuid: '7f3e9a02-0000-4000-8000-000000000004',
              from: 'director',
              what: 'how is book-a-lesson?',
            });
            const context = asContext({
              gitRoot,
              roster: [
                {
                  serial: SERIAL_SLUGLESS,
                  slug: null,
                  reachState: 'LIVE',
                  spawnedAt: null,
                },
              ],
            });
            const input = {
              serial: SERIAL_SLUGLESS,
              treeDir,
              session: 'session-case2',
              isStopAgain: false,
            };
            const first = await setPhoneStopReport(input, context);
            const again = await setPhoneStopReport(input, context);
            return { first, again, treeDir };
          },
        );

        then(
          'one notice carries both blocks: its own told, the rest named unsaid',
          () => {
            expect(result.first.notice).toContain(
              '🦫📬 1 text was queued for you',
            );
            expect(result.first.notice).toContain('board rack is full');
            expect(result.first.notice).toContain(
              '🦫📬 1 text waits at a seat no live clone owns, unsaid at your stop',
            );
            expect(result.first.notice).toContain(
              'mechanic: 1, from director (1)',
            );
            expect(result.first.notice).not.toContain('how is book-a-lesson'); // counts, never words
          },
        );

        then('the mixed notice matches its snapshot', () => {
          expect(result.first.notice).toContain(
            'rhx enroll claude --as @:mechanic',
          );
          expect(
            asSnapOfNotice({
              notice: result.first.notice,
              treeDir: result.treeDir,
            }),
          ).toMatchSnapshot();
        });

        then(
          'the next stop is silent: its own were told, the rest already named',
          () => {
            expect(result.again.notice).toEqual(null);
          },
        );
      });
    },
  );

  given('[case3] a roster read that fails', () => {
    when('[t0] the seat stops, then stops again in the same session', () => {
      const result = useThen(
        'the stop names why it could not tell',
        async () => {
          const { gitRoot, treeDir } = await genTree({
            slug: 'phone-stop-report-case3',
          });
          await genTextQueued({
            treeDir,
            seat: 'mechanic',
            uuid: '7f3e9a02-0000-4000-8000-000000000005',
            from: 'director',
            what: 'wetsuits are dry',
          });
          const context = asContext({
            gitRoot,
            roster: new MalfunctionError('rhachet clone list failed', {
              exitCode: 1,
              stderr: 'the clone registry is locked\n',
            }),
          });
          const input = {
            serial: SERIAL_MECHANIC,
            treeDir,
            session: 'session-case3',
            isStopAgain: false,
          };
          const first = await setPhoneStopReport(input, context);
          const again = await setPhoneStopReport(input, context);
          const blockedBefore = await setPhoneStopReport(
            { ...input, session: 'session-case3-b', isStopAgain: true },
            context,
          );

          // a new text lands between two stops of the same session
          await genTextQueued({
            treeDir,
            seat: 'mechanic',
            uuid: '7f3e9a02-0000-4000-8000-000000000009',
            from: 'foreman',
            what: 'fins are in the van',
          });
          const afterNewText = await setPhoneStopReport(input, context);
          const afterNewTextAgain = await setPhoneStopReport(input, context);
          return {
            first,
            again,
            blockedBefore,
            afterNewText,
            afterNewTextAgain,
          };
        },
      );

      then(
        'the first stop names the failed read, the serial, and the seat',
        () => {
          expect(result.first.notice).toContain(
            '🦫📬 1 text waits in this tree',
          );
          expect(result.first.notice).toContain(
            'why: rhachet clone list failed (exit 1: the clone registry is locked)',
          );
          expect(result.first.notice).toContain(
            'you: serial 9a2d7c11, seat unknown',
          );
          expect(result.first.notice).toContain(
            'mechanic: 1, from director (1)',
          );
        },
      );

      then(
        'the next stop of the session is silent, since the ledger named it',
        () => {
          expect(result.again.notice).toEqual(null);
        },
      );

      then('a stop claude already blocked is never blocked again', () => {
        expect(result.blockedBefore.notice).toEqual(null);
      });

      then(
        'a text new to the session is named at its next stop, never lost to the ledger',
        () => {
          // the ledger names each (text, reason) once: only the fresh text, never the one named before
          expect(result.afterNewText.notice).toContain(
            '🦫📬 1 text waits in this tree',
          );
          expect(result.afterNewText.notice).toContain(
            'mechanic: 1, from foreman (1)',
          );
          expect(result.afterNewText.notice).not.toContain(
            'fins are in the van',
          ); // counts, never words
        },
      );

      then(
        'once named, the new text is quiet for the rest of the session',
        () => {
          expect(result.afterNewTextAgain.notice).toEqual(null);
        },
      );
    });
  });

  given('[case4] a slugless seat whose stop ledger can not be written', () => {
    when('[t0] the seat stops', () => {
      const result = useThen('the stop tells the text it settled', async () => {
        const { gitRoot, treeDir } = await genTree({
          slug: 'phone-stop-report-case4',
        });
        const uuid = '7f3e9a02-0000-4000-8000-000000000006';
        await genTextQueued({
          treeDir,
          seat: SERIAL_SLUGLESS,
          uuid,
          from: 'director',
          what: 'the swell is up',
        });

        // a text at a seat no live clone owns: its why-not key is what the ledger must write
        await genTextQueued({
          treeDir,
          seat: 'mechanic',
          uuid: '7f3e9a02-0000-4000-8000-000000000007',
          from: 'director',
          what: 'how is book-a-lesson?',
        });

        // the ledger dir reads, but refuses a write: the fault lands after the settle
        const dirLedger = join(
          treeDir,
          '.agent/.cache/repo=bhuild/role=dispatcher/skill=phone.notifications',
        );
        await fs.mkdir(dirLedger, { recursive: true });
        await fs.chmod(dirLedger, 0o555);

        const logs: string[] = [];
        const context = asContext({
          gitRoot,
          logs,
          roster: [
            {
              serial: SERIAL_SLUGLESS,
              slug: null,
              reachState: 'LIVE',
              spawnedAt: null,
            },
          ],
        });
        const report = await setPhoneStopReport(
          {
            serial: SERIAL_SLUGLESS,
            treeDir,
            session: 'session-case4',
            isStopAgain: false,
          },
          context,
        );
        await fs.chmod(dirLedger, 0o755);
        const after = await daoPhoneMailbox.getOneByUuid({
          treeDir,
          clone: SERIAL_SLUGLESS,
          uuid,
          way: 'in',
        });
        return { report, logs, after };
      });

      then('the notice still tells the text, which settled DELIVERED', () => {
        expect(result.report.notice).toContain(
          '🦫📬 1 text was queued for you',
        );
        expect(result.report.notice).toContain('the swell is up');
        expect(result.report.notice).toContain('unsaid at your stop');
        expect(result.after?.record.status).toEqual('DELIVERED');
      });

      then('the ledger fault is named, never hidden', () => {
        expect(result.logs.join('\n')).toContain(
          '💥 MalfunctionError: the stop ledger write failed',
        );
      });
    });
  });
});
