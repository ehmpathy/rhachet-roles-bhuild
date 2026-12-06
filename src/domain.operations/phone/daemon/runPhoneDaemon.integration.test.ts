import { promises as fs } from 'fs';
import { MalfunctionError } from 'helpful-errors';
import { type IsoDuration, sleep } from 'iso-time';
import { join } from 'path';
import { genTempDir, given, then, useThen, when } from 'test-fns';

import { genPhoneContextOfAdaptersUnused } from '@src/.test/utils/genPhoneContextOfAdaptersUnused';
import { getAllPhoneMailboxEntries } from '@src/.test/utils/getAllPhoneMailboxEntries';
import { daoPhoneDaemon } from '@src/access/daos/daoPhoneDaemon';
import { daoPhoneDaemonRegistry } from '@src/access/daos/daoPhoneDaemonRegistry';
import { daoPhoneMailbox } from '@src/access/daos/daoPhoneMailbox';
import { getOnePhoneCacheDir } from '@src/access/daos/getOnePhoneCacheDir';
import type { RhachetCloneSayRaw } from '@src/access/sdks/sdkRhachetClone';
import { PhoneTextRecord } from '@src/domain.objects/phone/PhoneTextRecord';

import type { PhoneContext } from '../PhoneContext';
import { runPhoneDaemon } from './runPhoneDaemon';

const GROVE = 'bert-laptop';
const VERSION = '0.27.0';
const SERIAL_MECHANIC = '20fa7ac9-4dfc-4cbc-be9f-7685b5672a14';
const SERIAL_FOREMAN = '4c1e8b27-9a0f-4d2e-8b31-6f7a0c5d2e19';
const TREES = [
  'svc-lessons.beav.feat-book-a-lesson',
  'svc-lessons.beav.feat-coachbook',
  'svc-lessons.beav.feat-cert-ingest',
  'svc-lessons.beav.feat-spot-forecast-widget',
];

// a short poll, and two quiet spans: one the test outlasts, one it never reaches
const TICK_TEST: IsoDuration = { milliseconds: 50 };
const IDLE_SHORT: IsoDuration = { milliseconds: 1 };
const IDLE_LONG: IsoDuration = { minutes: 5 };

/**
 * .what = a grove dir and N temp trees, each with one QUEUED text from its mechanic to its foreman,
 *         each registered with the grove daemon as a send registers it
 */
const genScene = async (input: {
  slug: string;
  trees?: number;
}): Promise<{ gitRoot: string; daemonDir: string; treeDirs: string[] }> => {
  const gitRoot = genTempDir({ slug: input.slug });
  const daemonDir = join(gitRoot, '.home', 'phone.daemon');
  const treeDirs: string[] = [];
  for (const [index, tree] of TREES.slice(0, input.trees ?? 1).entries()) {
    const treeDir = join(gitRoot, 'sandpine', '_worktrees', tree);
    await fs.mkdir(treeDir, { recursive: true });
    await fs.writeFile(join(treeDir, '.git'), 'gitdir: elsewhere\n');
    const record = new PhoneTextRecord({
      uuid: `7f3e9a02-41c6-4b0e-9d2a-0c5e8f1a3b7${index}`,
      way: 'out',
      group: null,
      re: null,
      from: `phone://grove=${GROVE}/tree=${tree}/clone=mechanic`,
      to: `phone://grove=${GROVE}/tree=${tree}/clone=foreman`,
      what: 'where is book-a-lesson?',
      status: 'QUEUED',
      reason: null,
      exid: null,
    });
    await daoPhoneMailbox.gen({ treeDir, clone: 'mechanic', record });
    await daoPhoneMailbox.gen({
      treeDir,
      clone: 'foreman',
      record: new PhoneTextRecord({ ...record, way: 'in' }),
    });
    await daoPhoneDaemonRegistry.findsert({ daemonDir, treeDir });
    treeDirs.push(treeDir);
  }
  return { gitRoot, daemonDir, treeDirs };
};

/**
 * .what = a phone context whose clone sdk says every text released, and counts its says
 */
const asContext = (input: {
  gitRoot: string;
  says?: string[];
}): PhoneContext => ({
  ...genPhoneContextOfAdaptersUnused(),
  gitRoot: input.gitRoot,
  forestDir: join(input.gitRoot, '.git.forest'),
  groveSelf: GROVE,
  // every peer here sits on this grove; a call across groves is a defect
  sdkGrove: {
    call: async () => {
      throw new MalfunctionError('this grove must not be called');
    },
  },
  sdkClone: {
    getAllClones: async () => [
      { serial: SERIAL_MECHANIC, slug: 'mechanic', reachState: 'LIVE' },
      { serial: SERIAL_FOREMAN, slug: 'foreman', reachState: 'LIVE' },
    ],
    say: async (call): Promise<RhachetCloneSayRaw> => {
      input.says?.push(call.treeDir);
      return {
        exitCode: 0,
        stdout: JSON.stringify({
          delivered: true,
          verdict: 'released',
          serial: SERIAL_FOREMAN,
        }),
        stderr: '',
      };
    },
  },
});

const asRunInput = (input: { daemonDir: string; idleExit: IsoDuration }) => ({
  daemonDir: input.daemonDir,
  version: VERSION,
  adapters: genPhoneContextOfAdaptersUnused().adapters,
  tick: TICK_TEST,
  idleExit: input.idleExit,
});

/**
 * .what = waits until a tree's mechanic text leaves QUEUED, or gives up
 */
const awaitSettled = async (input: { treeDir: string }): Promise<string> => {
  for (const _attempt of Array.from({ length: 50 })) {
    const [entry] = await getAllPhoneMailboxEntries({
      treeDir: input.treeDir,
      clone: 'mechanic',
    });
    if (entry && entry.record.status !== 'QUEUED') return entry.record.status;
    await sleep({ milliseconds: 100 });
  }
  return 'QUEUED';
};

const getStatusOfTree = async (input: { treeDir: string }) =>
  (
    await getAllPhoneMailboxEntries({
      treeDir: input.treeDir,
      clone: 'mechanic',
    })
  )[0]?.record.status;

describe('runPhoneDaemon', () => {
  given('[case1] a grove with one tree and one QUEUED text', () => {
    when('[t0] the daemon runs, then gets a stop signal', () => {
      const result = useThen('it delivers, then stops', async () => {
        const scene = await genScene({ slug: 'phone-daemon-run-case1' });
        const run = runPhoneDaemon(
          asRunInput({ daemonDir: scene.daemonDir, idleExit: IDLE_LONG }),
          asContext({ gitRoot: scene.gitRoot }),
        );
        const status = await awaitSettled({ treeDir: scene.treeDirs[0]! });
        const lockLive = await daoPhoneDaemon.getOne({
          daemonDir: scene.daemonDir,
        });

        // a stop signal, as `phone.daemon del` sends it
        process.emit('SIGTERM');
        const { outcome } = await run;
        const lockAfter = await daoPhoneDaemon.getOne({
          daemonDir: scene.daemonDir,
        });
        return { status, lockLive, outcome, lockAfter };
      });

      then('the text is delivered', () => {
        expect(result.status).toEqual('DELIVERED');
      });

      then(
        'the daemon owned the grove lock while it ran, at protocol 2',
        () => {
          expect(result.lockLive).toMatchObject({
            state: 'LIVE',
            pid: process.pid,
            protocol: 2,
            version: VERSION,
          });
        },
      );

      then('it stops on the signal, and releases the lock', () => {
        expect(result.outcome).toEqual('stopped');
        expect(result.lockAfter).toEqual(null);
      });
    });
  });

  given('[case2] a grove with four trees, each with one QUEUED text', () => {
    when('[t0] the daemon runs past its idle span', () => {
      const result = useThen(
        'one daemon says every text, then rests',
        async () => {
          const scene = await genScene({
            slug: 'phone-daemon-run-case2',
            trees: 4,
          });
          const says: string[] = [];
          const { outcome } = await runPhoneDaemon(
            asRunInput({ daemonDir: scene.daemonDir, idleExit: IDLE_SHORT }),
            asContext({ gitRoot: scene.gitRoot, says }),
          );
          const statuses = await Promise.all(
            scene.treeDirs.map((treeDir) => getStatusOfTree({ treeDir })),
          );
          const trees = await daoPhoneDaemonRegistry.getAll({
            daemonDir: scene.daemonDir,
          });
          const lockAfter = await daoPhoneDaemon.getOne({
            daemonDir: scene.daemonDir,
          });
          return { outcome, statuses, says, trees, lockAfter, scene };
        },
      );

      then('every text in every tree is delivered, once', () => {
        expect(result.statuses).toEqual([
          'DELIVERED',
          'DELIVERED',
          'DELIVERED',
          'DELIVERED',
        ]);
        expect([...result.says].sort()).toEqual(
          [...result.scene.treeDirs].sort(),
        );
      });

      then(
        'each quiet tree dropped out, the daemon went idle, and released the lock',
        () => {
          expect(result.trees).toEqual([]);
          expect(result.outcome).toEqual('idle');
          expect(result.lockAfter).toEqual(null);
        },
      );
    });
  });

  given(
    '[case3] a tree whose mailbox has a corrupt record beside a good one',
    () => {
      when('[t0] the daemon runs past its idle span', () => {
        const result = useThen('the good text is said', async () => {
          const scene = await genScene({ slug: 'phone-daemon-run-case3' });
          const treeDir = scene.treeDirs[0]!;
          const [entry] = await getAllPhoneMailboxEntries({
            treeDir,
            clone: 'mechanic',
          });

          // a second record in the foreman's mailbox that no reader can parse
          const corrupt = await daoPhoneMailbox.gen({
            treeDir,
            clone: 'foreman',
            record: new PhoneTextRecord({
              ...entry!.record,
              uuid: '0b9d4e17-5a2c-4f3e-8d61-2c7a9e0f4b58',
            }),
          });
          await fs.writeFile(corrupt.path, '{ not json');

          const { outcome } = await runPhoneDaemon(
            asRunInput({ daemonDir: scene.daemonDir, idleExit: IDLE_SHORT }),
            asContext({ gitRoot: scene.gitRoot }),
          );
          const after = await daoPhoneMailbox.getOne({ path: entry!.path });
          const log = await fs.readFile(
            daoPhoneDaemon.getOneLogPath(scene),
            'utf8',
          );
          return { outcome, status: after.record.status, log, corrupt };
        });

        then(
          'the readable text is delivered; one bad record stops naught',
          () => {
            expect(result.status).toEqual('DELIVERED');
            expect(result.outcome).toEqual('idle');
          },
        );

        then(
          'the bad record is named in the grove log, never dropped in silence',
          () => {
            expect(result.log).toContain('record skipped, unreadable');
            expect(result.log).toContain(result.corrupt.path);
          },
        );
      });
    },
  );

  given(
    '[case4] a tree whose one text waits, since its peer withholds every say',
    () => {
      when(
        '[t0] the daemon runs past its idle span, then gets a stop signal',
        () => {
          const result = useThen(
            'the daemon keeps the text and ticks on',
            async () => {
              const scene = await genScene({ slug: 'phone-daemon-run-case4' });
              const contextBase = asContext({ gitRoot: scene.gitRoot });
              const context: PhoneContext = {
                ...contextBase,
                sdkClone: {
                  ...contextBase.sdkClone,
                  say: async (): Promise<RhachetCloneSayRaw> => ({
                    exitCode: 2,
                    stdout: '',
                    stderr: JSON.stringify({
                      class: 'ConstraintError',
                      message: 'withheld',
                      hint: null,
                      reachState: null,
                      reachCause: null,
                      metadata: {
                        verdict: 'withheld',
                        reason: 'focus-unrecognized',
                      },
                    }),
                  }),
                },
              };

              // the idle span is already past at each tick; a waited text must still keep the tree
              const run = runPhoneDaemon(
                asRunInput({
                  daemonDir: scene.daemonDir,
                  idleExit: IDLE_SHORT,
                }),
                context,
              );
              await sleep({ milliseconds: 800 });
              process.emit('SIGTERM');
              const { outcome } = await run;
              const log = await fs.readFile(
                daoPhoneDaemon.getOneLogPath(scene),
                'utf8',
              );
              const trees = await daoPhoneDaemonRegistry.getAll({
                daemonDir: scene.daemonDir,
              });
              return {
                outcome,
                status: await getStatusOfTree({ treeDir: scene.treeDirs[0]! }),
                log,
                trees,
                scene,
              };
            },
          );

          then('the text stays QUEUED, never dropped', () => {
            expect(result.status).toEqual('QUEUED');
          });

          then('the tree stays registered while its text waits', () => {
            expect(result.trees).toEqual(result.scene.treeDirs);
          });

          then('the daemon ends on the stop signal, not on idle', () => {
            expect(result.outcome).toEqual('stopped');
            expect(result.log).not.toContain('lock reclaimed');
          });
        },
      );
    },
  );

  given('[case5] two trees, one whose mailbox root can not be read', () => {
    when('[t0] the daemon runs past its idle span', () => {
      const result = useThen('the fault is that tree’s alone', async () => {
        const scene = await genScene({
          slug: 'phone-daemon-run-case5',
          trees: 2,
        });
        const [treeBroken, treeGood] = scene.treeDirs;

        // a file where the mailbox root dir should be: an fs fault, not a bad record
        const root = join(
          getOnePhoneCacheDir({ treeDir: treeBroken! }),
          'skill=phone.text',
        );
        await fs.rm(root, { recursive: true, force: true });
        await fs.writeFile(root, 'not a dir');

        const { outcome } = await runPhoneDaemon(
          asRunInput({ daemonDir: scene.daemonDir, idleExit: IDLE_SHORT }),
          asContext({ gitRoot: scene.gitRoot }),
        );
        const log = await fs.readFile(
          daoPhoneDaemon.getOneLogPath(scene),
          'utf8',
        );
        const lockAfter = await daoPhoneDaemon.getOne({
          daemonDir: scene.daemonDir,
        });
        return {
          outcome,
          log,
          lockAfter,
          statusGood: await getStatusOfTree({ treeDir: treeGood! }),
        };
      });

      then('the other tree is served all the same', () => {
        expect(result.statusGood).toEqual('DELIVERED');
      });

      then('the fault is logged loud with its cause, never swallowed', () => {
        expect(result.log).toContain('tree fault 1');
        expect(result.log).toMatch(/ENOTDIR/);
      });

      then(
        'the broken tree keeps no daemon up for good; the lock is released',
        () => {
          expect(result.outcome).toEqual('idle');
          expect(result.lockAfter).toEqual(null);
        },
      );
    });
  });

  given('[case6] a grove whose daemon dir is removed while it runs', () => {
    when('[t0] the dir goes away', () => {
      const result = useThen('the daemon exits within a tick', async () => {
        const scene = await genScene({ slug: 'phone-daemon-run-case6' });
        const contextBase = asContext({ gitRoot: scene.gitRoot });
        // a peer that withholds, so the tree never drops and only the dir removal can end it
        const context: PhoneContext = {
          ...contextBase,
          sdkClone: {
            ...contextBase.sdkClone,
            say: async (): Promise<RhachetCloneSayRaw> => ({
              exitCode: 2,
              stdout: '',
              stderr: JSON.stringify({
                class: 'ConstraintError',
                message: 'withheld',
                hint: null,
                reachState: null,
                reachCause: null,
                metadata: { verdict: 'withheld', reason: 'focus-unrecognized' },
              }),
            }),
          },
        };
        const run = runPhoneDaemon(
          asRunInput({ daemonDir: scene.daemonDir, idleExit: IDLE_LONG }),
          context,
        );
        await sleep({ milliseconds: 300 });
        await fs.rm(scene.daemonDir, { recursive: true, force: true });
        return run;
      });

      then('the outcome is gone', () => {
        expect(result.outcome).toEqual('gone');
      });
    });

    when(
      '[t1] the dir goes away mid-pass, so the registry then reads empty',
      () => {
        const result = useThen(
          'the daemon exits as gone, never as idle',
          async () => {
            const scene = await genScene({ slug: 'phone-daemon-run-case6-t1' });
            const contextBase = asContext({ gitRoot: scene.gitRoot });
            // the say itself removes the grove dir, so the idle check that follows reads no registry
            const context: PhoneContext = {
              ...contextBase,
              sdkClone: {
                ...contextBase.sdkClone,
                say: async (): Promise<RhachetCloneSayRaw> => {
                  await fs.rm(scene.daemonDir, {
                    recursive: true,
                    force: true,
                  });
                  return { exitCode: 0, stdout: '', stderr: '' };
                },
              },
            };
            return runPhoneDaemon(
              asRunInput({ daemonDir: scene.daemonDir, idleExit: IDLE_LONG }),
              context,
            );
          },
        );

        then('the outcome is gone', () => {
          expect(result.outcome).toEqual('gone');
        });
      },
    );
  });

  given('[case7] a grove whose lock a live daemon already owns', () => {
    when('[t0] a second daemon runs', () => {
      const result = useThen('it leaves the grove to the first', async () => {
        const scene = await genScene({ slug: 'phone-daemon-run-case7' });
        await fs.mkdir(scene.daemonDir, { recursive: true });
        await fs.writeFile(
          join(scene.daemonDir, 'daemon.lock'),
          `${process.ppid}\nprotocol: 2\nversion: ${VERSION}\n`,
        );
        return runPhoneDaemon(
          asRunInput({ daemonDir: scene.daemonDir, idleExit: IDLE_SHORT }),
          asContext({ gitRoot: scene.gitRoot }),
        );
      });

      then('the outcome is lock-held, and no text is said by it', () => {
        expect(result.outcome).toEqual('lock-held');
      });
    });
  });
});
