import { promises as fs } from 'fs';
import { MalfunctionError } from 'helpful-errors';
import { asIsoTimeStamp, type IsoTimeStamp } from 'iso-time';
import { join } from 'path';
import { genTempDir, given, then, useThen, when } from 'test-fns';

import { getAllPhoneMailboxEntries } from '@src/.test/utils/getAllPhoneMailboxEntries';
import {
  daoPhoneMailbox,
  type PhoneMailboxEntry,
} from '@src/access/daos/daoPhoneMailbox';
import type { RhachetCloneSayRaw } from '@src/access/sdks/sdkRhachetClone';
import { PhoneAddress } from '@src/domain.objects/phone/PhoneAddress';
import { PhoneSelf } from '@src/domain.objects/phone/PhoneSelf';
import { PhoneTextRecord } from '@src/domain.objects/phone/PhoneTextRecord';
import type { PhoneTreeClone } from '@src/domain.objects/phone/PhoneTreeClone';
import type { PhoneTreeInstall } from '@src/domain.objects/phone/PhoneTreeInstall';

import { asPhoneTextGetOutput } from '../render/asPhoneTextGetOutput';
import { delPhoneText } from '../text/delPhoneText';
import { setPhoneTextsToldAtStop } from '../text/setPhoneTextsToldAtStop';
import type { PhoneDaemonContext } from './PhoneDaemonContext';
import { setPhoneDeliveriesOfTree } from './setPhoneDeliveriesOfTree';

const GROVE = 'bert-laptop';
const TREE = 'svc-lessons.beav.feat-book-a-lesson';
const SERIAL_MECHANIC = '20fa7ac9-4dfc-4cbc-be9f-7685b5672a14';
const SERIAL_FOREMAN = '4c1e8b27-9a0f-4d2e-8b31-6f7a0c5d2e19';
const UUID_HEAD = '7f3e9a02-41c6-4b0e-9d2a-0c5e8f1a3b77';
const UUID_TRAIL = '3d9b41e7-5a2c-4f3e-8d61-2c7a9e0f4b58';

// the seat spawned a day before its tree's rhachet was installed: a stale host
const SPAWNED_STALE = asIsoTimeStamp('2026-11-28T09:00:00.000Z');
const SPAWNED_CURRENT = asIsoTimeStamp('2026-11-30T09:00:00.000Z');
const INSTALL: PhoneTreeInstall = {
  version: '1.54.2',
  installedAt: asIsoTimeStamp('2026-11-29T09:00:00.000Z'),
};

type SayVerdict =
  | 'withheld:input-region-dirty'
  | 'withheld:modal'
  | 'dead'
  | 'released';

/**
 * .what = a pid above any the kernel issues, so a claim that names it is stale
 */
const PID_DEAD = 4194303999;

/**
 * .what = what the foreman's say returns this tick, and when its host spawned; a test may change
 *         the verdict between ticks
 * .note = rosterFaults makes the tree's clone list fail, as a rhachet that exits nonzero would
 */
type SceneOfSay = {
  verdict: SayVerdict;
  spawnedAt: IsoTimeStamp | null;
  rosterFaults?: boolean;
};

/**
 * .what = a temp tree where the mechanic has sent the foreman two texts, both QUEUED
 * .note = a send writes two copies: the mechanic's `out`, and the foreman's `in` the daemon says
 */
const genScene = async (input: {
  slug: string;
}): Promise<{ gitRoot: string; treeDir: string }> => {
  const gitRoot = genTempDir({ slug: input.slug });
  const treeDir = join(gitRoot, 'sandpine', '_worktrees', TREE);
  await fs.mkdir(treeDir, { recursive: true });
  await fs.writeFile(join(treeDir, '.git'), 'gitdir: elsewhere\n');
  for (const [uuid, what] of [
    [UUID_HEAD, 'text me when green'],
    [UUID_TRAIL, 'the lesson calendar api is live in prep'],
  ] as const) {
    const record = new PhoneTextRecord({
      uuid,
      way: 'out',
      group: null,
      re: null,
      from: `phone://grove=${GROVE}/tree=${TREE}/clone=mechanic`,
      to: `phone://grove=${GROVE}/tree=${TREE}/clone=foreman`,
      what,
      status: 'QUEUED',
      reason: null,
      stalled: false,
    });
    await daoPhoneMailbox.gen({ treeDir, clone: 'mechanic', record });
    await daoPhoneMailbox.gen({
      treeDir,
      clone: 'foreman',
      record: new PhoneTextRecord({ ...record, way: 'in' }),
    });
  }
  return { gitRoot, treeDir };
};

/**
 * .what = the raw say rhachet returns for a verdict
 */
const asSayRaw = (input: { verdict: SayVerdict }): RhachetCloneSayRaw => {
  if (input.verdict === 'released')
    return {
      exitCode: 0,
      stdout: JSON.stringify({
        delivered: true,
        verdict: 'released',
        serial: SERIAL_FOREMAN,
      }),
      stderr: '',
    };
  if (input.verdict === 'dead')
    return {
      exitCode: 2,
      stdout: '',
      stderr: JSON.stringify({
        class: 'ConstraintError',
        message: 'clone is dead',
        hint: null,
        reachState: 'DEAD',
        reachCause: 'its host exited',
        metadata: {},
      }),
    };
  return {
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
        reason:
          input.verdict === 'withheld:modal'
            ? 'modal-holds-focus'
            : 'input-region-dirty',
      },
    }),
  };
};

/**
 * .what = the tree's roster: the mechanic and the foreman, both live
 */
const asRoster = (input: {
  spawnedAt: IsoTimeStamp | null;
}): PhoneTreeClone[] => [
  {
    serial: SERIAL_MECHANIC,
    slug: 'mechanic',
    reachState: 'LIVE',
    spawnedAt: null,
  },
  {
    serial: SERIAL_FOREMAN,
    slug: 'foreman',
    reachState: 'LIVE',
    spawnedAt: input.spawnedAt,
  },
];

/**
 * .what = a daemon context whose foreman answers each say with the scene's current verdict, and
 *         whose mechanic takes every notice; each notice said to the mechanic is kept
 */
const asContext = (input: {
  gitRoot: string;
  scene: SceneOfSay;
  notices: string[];
  log: string[];
}): PhoneDaemonContext => ({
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
    getAllClones: async () => {
      if (input.scene.rosterFaults)
        throw new MalfunctionError('rhachet clone list failed', {
          stderr: 'exited 1',
        });
      return asRoster({ spawnedAt: input.scene.spawnedAt });
    },
    say: async (call): Promise<RhachetCloneSayRaw> => {
      // .note = deliberate mutation: the test reads each notice said to the mechanic
      if (call.clone === 'mechanic') {
        input.notices.push(call.what);
        return asSayRaw({ verdict: 'released' });
      }
      return asSayRaw({ verdict: input.scene.verdict });
    },
    getOneInstall: async () => INSTALL,
  },
  // .note = deliberate mutation: the test reads each line the daemon logs
  log: (line) => input.log.push(line),
});

/**
 * .what = one daemon tick over the scene's tree; returns its tally of fates
 */
const runTick = async (input: {
  treeDir: string;
  context: PhoneDaemonContext;
}): Promise<Record<'said' | 'waited' | 'settled', number>> =>
  setPhoneDeliveriesOfTree(
    { treeDir: input.treeDir, treeSelf: TREE, state: { isStopped: false } },
    input.context,
  );

/**
 * .what = a clone of the scene's tree, as a phone verb runs it
 */
const asSelf = (input: {
  treeDir: string;
  clone: 'mechanic' | 'foreman';
}): PhoneSelf =>
  new PhoneSelf({
    serial: input.clone === 'mechanic' ? SERIAL_MECHANIC : SERIAL_FOREMAN,
    treeDir: input.treeDir,
    address: new PhoneAddress({ grove: GROVE, tree: TREE, clone: input.clone }),
  });

/**
 * .what = a scene whose head is stalled past the bound, on a stale host
 */
const genSceneStalled = async (input: {
  slug: string;
}): Promise<{
  sceneDirs: { gitRoot: string; treeDir: string };
  context: PhoneDaemonContext;
}> => {
  const sceneDirs = await genScene({ slug: input.slug });
  const context = asContext({
    gitRoot: sceneDirs.gitRoot,
    scene: { verdict: 'withheld:input-region-dirty', spawnedAt: SPAWNED_STALE },
    notices: [],
    log: [],
  });
  await runTick({ treeDir: sceneDirs.treeDir, context });
  await setWithheldBackdated(sceneDirs);
  await runTick({ treeDir: sceneDirs.treeDir, context });
  return { sceneDirs, context };
};

/**
 * .what = moves the head's withheld clock back past the stall bound, as if it had waited 11 min
 */
const setWithheldBackdated = async (input: {
  treeDir: string;
}): Promise<void> => {
  const head = await getOneCopy({
    treeDir: input.treeDir,
    clone: 'foreman',
    uuid: UUID_HEAD,
  });
  const past = new Date(Date.now() - 11 * 60 * 1000);
  await fs.utimes(`${head.path}.withheld`, past, past);
};

/**
 * .what = one copy of a text, by the clone whose mailbox has it
 */
const getOneCopy = async (input: {
  treeDir: string;
  clone: string;
  uuid: string;
}): Promise<PhoneMailboxEntry> => {
  const entries = await getAllPhoneMailboxEntries({
    treeDir: input.treeDir,
    clone: input.clone,
  });
  const found = entries.find((entry) => entry.record.uuid === input.uuid);
  if (!found)
    throw new MalfunctionError('copy absent from mailbox', { ...input });
  return found;
};

/**
 * .what = is the head's withheld clock on disk
 */
const isWithheldClockPresent = async (input: {
  treeDir: string;
}): Promise<boolean> => {
  const head = await getOneCopy({
    treeDir: input.treeDir,
    clone: 'foreman',
    uuid: UUID_HEAD,
  });
  return isFilePresent({ path: `${head.path}.withheld` });
};

/**
 * .what = is a file on disk
 * .note = only an absent file reads false; any other fault is thrown, never read as absence
 */
const isFilePresent = async (input: { path: string }): Promise<boolean> =>
  fs
    .stat(input.path)
    .then(() => true)
    .catch((error: NodeJS.ErrnoException) => {
      if (error.code === 'ENOENT') return false;
      throw error;
    });

describe('setPhoneDeliveriesOfTree', () => {
  given(
    '[case1] an idle receiver whose say is always withheld as a dirty input box, on a stale host (vision §1)',
    () => {
      when(
        '[t0] the daemon ticks, the head waits past the stall bound, then ticks again',
        () => {
          const result = useThen('the head is marked STALLED', async () => {
            const sceneDirs = await genScene({ slug: 'phone-stall-case1' });
            const scene: SceneOfSay = {
              verdict: 'withheld:input-region-dirty',
              spawnedAt: SPAWNED_STALE,
            };
            const notices: string[] = [];
            const log: string[] = [];
            const context = asContext({
              gitRoot: sceneDirs.gitRoot,
              scene,
              notices,
              log,
            });
            // count the install reads on the injected fake itself, never via the mock toolkit
            const installReads: string[] = [];
            const getOneInstallOfScene = context.sdkClone.getOneInstall;
            context.sdkClone.getOneInstall = async (
              ...args: Parameters<typeof getOneInstallOfScene>
            ) => {
              installReads.push('read');
              return getOneInstallOfScene(...args);
            };

            // under the bound: it waits, unmarked, and its clock starts
            await runTick({ treeDir: sceneDirs.treeDir, context });
            const installReadsUnder = installReads.length;
            const headUnder = await getOneCopy({
              treeDir: sceneDirs.treeDir,
              clone: 'foreman',
              uuid: UUID_HEAD,
            });
            const clockUnder = await isWithheldClockPresent(sceneDirs);
            const noticesUnder = notices.length;

            // past the bound: it is marked stalled, with suspect, check, and cure
            await setWithheldBackdated(sceneDirs);
            await runTick({ treeDir: sceneDirs.treeDir, context });
            const headIn = await getOneCopy({
              treeDir: sceneDirs.treeDir,
              clone: 'foreman',
              uuid: UUID_HEAD,
            });
            const headOut = await getOneCopy({
              treeDir: sceneDirs.treeDir,
              clone: 'mechanic',
              uuid: UUID_HEAD,
            });
            const trailOut = await getOneCopy({
              treeDir: sceneDirs.treeDir,
              clone: 'mechanic',
              uuid: UUID_TRAIL,
            });
            const trailIn = await getOneCopy({
              treeDir: sceneDirs.treeDir,
              clone: 'foreman',
              uuid: UUID_TRAIL,
            });
            const noticesPast = [...notices];

            // the sender's own thread, as `phone.text get` renders it
            const threadOfSender = asPhoneTextGetOutput({
              entries: await getAllPhoneMailboxEntries({
                treeDir: sceneDirs.treeDir,
                clone: 'mechanic',
              }),
              unreadable: [],
              daemon: 'LIVE',
              self: `phone://grove=${GROVE}/tree=${TREE}/clone=mechanic`,
            });

            // a later tick, as after a daemon restart, reads the mark and tells naught again
            const clockMtimeStalled = (await fs.stat(`${headIn.path}.withheld`))
              .mtimeMs;
            await runTick({ treeDir: sceneDirs.treeDir, context });
            const noticesAfterRepeat = notices.length;
            const clockMtimeRepeat = (await fs.stat(`${headIn.path}.withheld`))
              .mtimeMs;
            const headRepeat = await getOneCopy({
              treeDir: sceneDirs.treeDir,
              clone: 'foreman',
              uuid: UUID_HEAD,
            });

            // the peer clears: the head lands, then the text behind it
            // .note = deliberate mutation: the fake peer answers by the scene each tick reads
            scene.verdict = 'released';
            await runTick({ treeDir: sceneDirs.treeDir, context });
            await runTick({ treeDir: sceneDirs.treeDir, context });
            const headCleared = await getOneCopy({
              treeDir: sceneDirs.treeDir,
              clone: 'mechanic',
              uuid: UUID_HEAD,
            });
            const trailCleared = await getOneCopy({
              treeDir: sceneDirs.treeDir,
              clone: 'mechanic',
              uuid: UUID_TRAIL,
            });
            const clockCleared = await isWithheldClockPresent(sceneDirs);

            return {
              headUnder,
              clockUnder,
              noticesUnder,
              installReadsUnder,
              headIn,
              headOut,
              trailOut,
              trailIn,
              noticesPast,
              threadOfSender,
              noticesAfterRepeat,
              clockMtimeStalled,
              clockMtimeRepeat,
              headRepeat,
              headCleared,
              trailCleared,
              clockCleared,
              log,
            };
          });

          then('under the bound, the head waits QUEUED, unmarked', () => {
            expect(result.headUnder.record.status).toEqual('QUEUED');
            expect(result.headUnder.record.stalled).toEqual(false);
            expect(result.headUnder.record.reason).toEqual(
              'peer input box reads as typed text',
            );
            expect(result.clockUnder).toEqual(true);
            expect(result.noticesUnder).toEqual(0);
          });

          then(
            'under the bound, the host age is never read for a cause',
            () => {
              expect(result.installReadsUnder).toEqual(0);
            },
          );

          then(
            'past the bound, the head is marked stalled with suspect, check, and cure',
            () => {
              expect(result.headIn.record.status).toEqual('QUEUED');
              expect(result.headIn.record.stalled).toEqual(true);
              expect(result.headIn.record.reason).toContain(
                'withheld 10m+: peer input box reads as typed text',
              );
              expect(result.headIn.record.reason).toContain(
                'suspect: stale host bundle',
              );
              expect(result.headIn.record.reason).toContain(
                "this tree's rhachet 1.54.2",
              );
              expect(result.headIn.record.reason).toContain(
                `check: in tree ${TREE} → rhx clone get @:foreman --what buffer`,
              );
              expect(result.headIn.record.reason).toContain('cure: ');
            },
          );

          then("the sender's `phone.text get` reads both as STALLED", () => {
            expect(result.threadOfSender).toContain(
              'STALLED · withheld 10m+: peer input box reads as typed text',
            );
            expect(result.threadOfSender).toContain(
              'STALLED · behind 7f3e9a02',
            );
            expect(result.threadOfSender).not.toContain('QUEUED');
          });

          then("the mark is mirrored onto the sender's own copy", () => {
            expect(result.headOut.record.stalled).toEqual(true);
            expect(result.headOut.record.reason).toEqual(
              result.headIn.record.reason,
            );
          });

          then('the text behind it is marked behind the head', () => {
            expect(result.trailOut.record.status).toEqual('QUEUED');
            expect(result.trailOut.record.stalled).toEqual(true);
            expect(result.trailOut.record.reason).toEqual('behind 7f3e9a02');
          });

          then(
            "the receiver's own copy of the trail reads the same mark (vision §6)",
            () => {
              expect(result.trailIn.record.stalled).toEqual(true);
              expect(result.trailIn.record.reason).toEqual('behind 7f3e9a02');
            },
          );

          then(
            'the sender is told once, with the count behind, and no restart tells it again',
            () => {
              expect(result.noticesPast).toHaveLength(1);
              expect(result.noticesPast[0]).toContain('STALLED');
              expect(result.noticesPast[0]).toContain('1 text');
              expect(result.noticesAfterRepeat).toEqual(1);
            },
          );

          then('a repeat tick keeps the mark and never moves the clock', () => {
            expect(result.headRepeat.record.stalled).toEqual(true);
            expect(result.headRepeat.record.reason).toEqual(
              result.headIn.record.reason,
            );
            expect(result.clockMtimeRepeat).toEqual(result.clockMtimeStalled);
          });

          then('the notice matches the snapshot', () => {
            expect(result.noticesPast[0]).toMatchSnapshot();
          });

          then(
            'once the peer clears, both land in order, the marks and the clock gone',
            () => {
              expect(result.headCleared.record.status).toEqual('DELIVERED');
              expect(result.headCleared.record.stalled).toEqual(false);
              expect(result.trailCleared.record.status).toEqual('DELIVERED');
              expect(result.trailCleared.record.stalled).toEqual(false);
              expect(result.clockCleared).toEqual(false);
            },
          );

          then('the daemon log names the stall once, in short', () => {
            const stallLines = result.log.filter(
              (line) =>
                line.includes(`${UUID_HEAD}`) && line.includes('STALLED'),
            );
            expect(stallLines).toHaveLength(1);
            expect(stallLines[0]).toContain('suspect: stale host bundle');
          });
        },
      );
    },
  );

  given('[case2] a withheld head on a host spawned after its install', () => {
    when('[t0] it waits past the stall bound', () => {
      const result = useThen('the suspect is a human or a ghost', async () => {
        const sceneDirs = await genScene({ slug: 'phone-stall-case2' });
        const context = asContext({
          gitRoot: sceneDirs.gitRoot,
          scene: {
            verdict: 'withheld:input-region-dirty',
            spawnedAt: SPAWNED_CURRENT,
          },
          notices: [],
          log: [],
        });
        await runTick({ treeDir: sceneDirs.treeDir, context });
        await setWithheldBackdated(sceneDirs);
        await runTick({ treeDir: sceneDirs.treeDir, context });
        return getOneCopy({
          treeDir: sceneDirs.treeDir,
          clone: 'mechanic',
          uuid: UUID_HEAD,
        });
      });

      then('it is stalled, and names no stale host', () => {
        expect(result.record.stalled).toEqual(true);
        expect(result.record.reason).toContain("the seat's host is current");
        expect(result.record.reason).not.toContain('stale host bundle');
      });
    });
  });

  given('[case3] a withheld head whose seat reports no spawn instant', () => {
    when('[t0] it waits past the stall bound', () => {
      const result = useThen('the suspect is unread', async () => {
        const sceneDirs = await genScene({ slug: 'phone-stall-case3' });
        const context = asContext({
          gitRoot: sceneDirs.gitRoot,
          scene: { verdict: 'withheld:input-region-dirty', spawnedAt: null },
          notices: [],
          log: [],
        });
        await runTick({ treeDir: sceneDirs.treeDir, context });
        await setWithheldBackdated(sceneDirs);
        await runTick({ treeDir: sceneDirs.treeDir, context });
        return getOneCopy({
          treeDir: sceneDirs.treeDir,
          clone: 'mechanic',
          uuid: UUID_HEAD,
        });
      });

      then(
        'it is stalled, and says the host age is unread, never a guess',
        () => {
          expect(result.record.stalled).toEqual(true);
          expect(result.record.reason).toContain('suspect: unread');
        },
      );
    });
  });

  given(
    '[case4] a head whose withheld kind flaps from a dirty box to a modal',
    () => {
      when(
        '[t0] the clock starts on the dirty box, the kind flaps, then the bound passes',
        () => {
          const result = useThen(
            'the flap never resets the clock',
            async () => {
              const sceneDirs = await genScene({ slug: 'phone-stall-case4' });
              const scene: SceneOfSay = {
                verdict: 'withheld:input-region-dirty',
                spawnedAt: SPAWNED_STALE,
              };
              const context = asContext({
                gitRoot: sceneDirs.gitRoot,
                scene,
                notices: [],
                log: [],
              });
              await runTick({ treeDir: sceneDirs.treeDir, context });
              await setWithheldBackdated(sceneDirs);
              // .note = deliberate mutation: the fake peer answers by the scene each tick reads
              scene.verdict = 'withheld:modal';
              await runTick({ treeDir: sceneDirs.treeDir, context });
              return getOneCopy({
                treeDir: sceneDirs.treeDir,
                clone: 'mechanic',
                uuid: UUID_HEAD,
              });
            },
          );

          then('it is stalled by the modal kind, with its own cure', () => {
            expect(result.record.stalled).toEqual(true);
            expect(result.record.reason).toContain(
              'withheld 10m+: peer at a modal',
            );
            expect(result.record.reason).not.toContain('stale host bundle');
          });
        },
      );
    },
  );

  given('[case5] a stalled head that the sender withdraws', () => {
    when('[t0] the head is settled WITHDRAWN', () => {
      const result = useThen('its clock goes with it', async () => {
        const sceneDirs = await genScene({ slug: 'phone-stall-case5' });
        const context = asContext({
          gitRoot: sceneDirs.gitRoot,
          scene: {
            verdict: 'withheld:input-region-dirty',
            spawnedAt: SPAWNED_STALE,
          },
          notices: [],
          log: [],
        });
        await runTick({ treeDir: sceneDirs.treeDir, context });
        await setWithheldBackdated(sceneDirs);
        await runTick({ treeDir: sceneDirs.treeDir, context });
        const head = await getOneCopy({
          treeDir: sceneDirs.treeDir,
          clone: 'foreman',
          uuid: UUID_HEAD,
        });
        const clockBefore = await isWithheldClockPresent(sceneDirs);
        await daoPhoneMailbox.set({
          entry: head,
          status: 'WITHDRAWN',
          reason: null,
          stalled: false,
        });
        const clockAfter = await isFilePresent({
          path: `${head.path}.withheld`,
        });
        return { clockBefore, clockAfter };
      });

      then('the withheld clock is removed on the settle', () => {
        expect(result.clockBefore).toEqual(true);
        expect(result.clockAfter).toEqual(false);
      });
    });
  });

  given(
    '[case6] a text behind a stalled head, with a stale say claim a dead daemon left',
    () => {
      when('[t0] the tick marks the head stalled', () => {
        const result = useThen(
          'the trail is settled FAULTED, not marked',
          async () => {
            const sceneDirs = await genScene({ slug: 'phone-stall-case6' });
            const notices: string[] = [];
            const context = asContext({
              gitRoot: sceneDirs.gitRoot,
              scene: {
                verdict: 'withheld:input-region-dirty',
                spawnedAt: SPAWNED_STALE,
              },
              notices,
              log: [],
            });
            await runTick({ treeDir: sceneDirs.treeDir, context });
            await setWithheldBackdated(sceneDirs);

            // a daemon died mid-say on the trail: its claim names a dead pid and the `say` act
            const trailIn = await getOneCopy({
              treeDir: sceneDirs.treeDir,
              clone: 'foreman',
              uuid: UUID_TRAIL,
            });
            await fs.writeFile(`${trailIn.path}.claim`, `${PID_DEAD} say\n`);

            const tally = await runTick({
              treeDir: sceneDirs.treeDir,
              context,
            });
            const trailOut = await getOneCopy({
              treeDir: sceneDirs.treeDir,
              clone: 'mechanic',
              uuid: UUID_TRAIL,
            });
            return { tally, trailOut, notices: [...notices] };
          },
        );

        then('the trail settles FAULTED, never said again', () => {
          expect(result.trailOut.record.status).toEqual('FAULTED');
          expect(result.trailOut.record.stalled).toEqual(false);
        });

        then('the tick tallies the trail as settled, not waited', () => {
          expect(result.tally).toEqual({ said: 0, waited: 1, settled: 1 });
        });

        then('the sender is told of the stall and of the fault', () => {
          expect(result.notices).toHaveLength(2);
          expect(result.notices.some((one) => one.includes('is STALLED'))).toBe(
            true,
          );
          expect(
            result.notices.some((one) => one.includes('was FAULTED')),
          ).toBe(true);
        });
      });
    },
  );

  given('[case7] a stalled head whose peer then dies', () => {
    when('[t0] the head stalls, then its say reads the peer DEAD', () => {
      const result = useThen(
        'the head and the trail clear their marks',
        async () => {
          const sceneDirs = await genScene({ slug: 'phone-stall-case7' });
          const scene: SceneOfSay = {
            verdict: 'withheld:input-region-dirty',
            spawnedAt: SPAWNED_STALE,
          };
          const context = asContext({
            gitRoot: sceneDirs.gitRoot,
            scene,
            notices: [],
            log: [],
          });
          await runTick({ treeDir: sceneDirs.treeDir, context });
          await setWithheldBackdated(sceneDirs);
          await runTick({ treeDir: sceneDirs.treeDir, context });
          const trailStalled = await getOneCopy({
            treeDir: sceneDirs.treeDir,
            clone: 'mechanic',
            uuid: UUID_TRAIL,
          });

          // .note = deliberate mutation: the fake peer answers by the scene each tick reads
          scene.verdict = 'dead';
          await runTick({ treeDir: sceneDirs.treeDir, context });
          const head = await getOneCopy({
            treeDir: sceneDirs.treeDir,
            clone: 'mechanic',
            uuid: UUID_HEAD,
          });
          const trail = await getOneCopy({
            treeDir: sceneDirs.treeDir,
            clone: 'mechanic',
            uuid: UUID_TRAIL,
          });
          const clock = await isWithheldClockPresent(sceneDirs);
          return { trailStalled, head, trail, clock };
        },
      );

      then('the trail was stalled behind the head first', () => {
        expect(result.trailStalled.record.stalled).toEqual(true);
      });

      then('the head waits on the dead peer, unmarked, its clock kept', () => {
        expect(result.head.record.status).toEqual('QUEUED');
        expect(result.head.record.stalled).toEqual(false);
        expect(result.head.record.reason).toContain('DEAD');
        expect(result.clock).toEqual(true);
      });

      then('the trail clears to plain QUEUED', () => {
        expect(result.trail.record.status).toEqual('QUEUED');
        expect(result.trail.record.stalled).toEqual(false);
        expect(result.trail.record.reason).toEqual(null);
      });
    });
  });

  given('[case8] a stalled head when the receiver stops', () => {
    when("[t0] the receiver's stop hook tells its texts", () => {
      const result = useThen('the stalled texts are told', async () => {
        const { sceneDirs, context } = await genSceneStalled({
          slug: 'phone-stall-case8',
        });
        const { told } = await setPhoneTextsToldAtStop(
          { self: asSelf({ treeDir: sceneDirs.treeDir, clone: 'foreman' }) },
          context,
        );
        const head = await getOneCopy({
          treeDir: sceneDirs.treeDir,
          clone: 'mechanic',
          uuid: UUID_HEAD,
        });
        const clock = await isWithheldClockPresent(sceneDirs);
        return { told, head, clock };
      });

      then('both texts are told, the head first', () => {
        expect(result.told.map((entry) => entry.record.uuid)).toEqual([
          UUID_HEAD,
          UUID_TRAIL,
        ]);
      });

      then("the head lands DELIVERED on the sender's copy, unmarked", () => {
        expect(result.head.record.status).toEqual('DELIVERED');
        expect(result.head.record.stalled).toEqual(false);
      });

      then('its withheld clock is gone', () => {
        expect(result.clock).toEqual(false);
      });
    });
  });

  given('[case9] a stalled head its sender withdraws', () => {
    when('[t0] the sender runs phone.text del on it', () => {
      const result = useThen('it is withdrawn', async () => {
        const { sceneDirs, context } = await genSceneStalled({
          slug: 'phone-stall-case9',
        });
        const withdrawn = await delPhoneText(
          {
            text: '7f3e9a02',
            self: asSelf({ treeDir: sceneDirs.treeDir, clone: 'mechanic' }),
          },
          context,
        );
        const clock = await isWithheldClockPresent(sceneDirs);
        return { withdrawn, clock };
      });

      then('it reports the text was STALLED before the withdraw', () => {
        expect(result.withdrawn.statusBefore).toEqual('QUEUED');
        expect(result.withdrawn.stalledBefore).toEqual(true);
        expect(result.withdrawn.entry.record.status).toEqual('WITHDRAWN');
      });

      then('its withheld clock is gone', () => {
        expect(result.clock).toEqual(false);
      });
    });
  });

  given(
    '[case10] a stalled head whose roster read then faults (vision §4)',
    () => {
      when('[t0] a tick meets a clone list that fails', () => {
        const result = useThen('the stall survives the fault', async () => {
          const { sceneDirs } = await genSceneStalled({
            slug: 'phone-stall-case10',
          });
          const headBefore = await getOneCopy({
            treeDir: sceneDirs.treeDir,
            clone: 'mechanic',
            uuid: UUID_HEAD,
          });
          const scene: SceneOfSay = {
            verdict: 'withheld:input-region-dirty',
            spawnedAt: SPAWNED_STALE,
            rosterFaults: true,
          };
          const log: string[] = [];
          const context = asContext({
            gitRoot: sceneDirs.gitRoot,
            scene,
            notices: [],
            log,
          });
          await runTick({ treeDir: sceneDirs.treeDir, context });
          const head = await getOneCopy({
            treeDir: sceneDirs.treeDir,
            clone: 'mechanic',
            uuid: UUID_HEAD,
          });
          const trail = await getOneCopy({
            treeDir: sceneDirs.treeDir,
            clone: 'mechanic',
            uuid: UUID_TRAIL,
          });
          const clock = await isWithheldClockPresent(sceneDirs);
          return { headBefore, head, trail, clock, log };
        });

        then('the head stays STALLED, its reason unchanged', () => {
          expect(result.headBefore.record.stalled).toEqual(true);
          expect(result.head.record.status).toEqual('QUEUED');
          expect(result.head.record.stalled).toEqual(true);
          expect(result.head.record.reason).toEqual(
            result.headBefore.record.reason,
          );
        });

        then('the withheld clock runs on', () => {
          expect(result.clock).toEqual(true);
        });

        then('the trail stays STALLED behind it', () => {
          expect(result.trail.record.stalled).toEqual(true);
          expect(result.trail.record.reason).toEqual('behind 7f3e9a02');
        });

        then('the daemon log names the fault', () => {
          expect(
            result.log.some((line) =>
              line.includes('faulted while STALLED: rhachet clone list failed'),
            ),
          ).toEqual(true);
        });
      });
    },
  );

  given(
    '[case11] a withheld head crosses the bound while its roster read faults',
    () => {
      when('[t0] the roster faults past the bound, then reads again', () => {
        const result = useThen('the bound still bites', async () => {
          const sceneDirs = await genScene({ slug: 'phone-stall-case11' });
          const scene: SceneOfSay = {
            verdict: 'withheld:input-region-dirty',
            spawnedAt: SPAWNED_STALE,
          };
          const notices: string[] = [];
          const context = asContext({
            gitRoot: sceneDirs.gitRoot,
            scene,
            notices,
            log: [],
          });
          await runTick({ treeDir: sceneDirs.treeDir, context });
          await setWithheldBackdated(sceneDirs);

          // .note = deliberate mutation: the fake roster answers by the scene each tick reads
          scene.rosterFaults = true;
          await runTick({ treeDir: sceneDirs.treeDir, context });
          const headFaulted = await getOneCopy({
            treeDir: sceneDirs.treeDir,
            clone: 'mechanic',
            uuid: UUID_HEAD,
          });
          const clockFaulted = await isWithheldClockPresent(sceneDirs);

          // .note = deliberate mutation: the roster reads again
          scene.rosterFaults = false;
          await runTick({ treeDir: sceneDirs.treeDir, context });
          const headAfter = await getOneCopy({
            treeDir: sceneDirs.treeDir,
            clone: 'mechanic',
            uuid: UUID_HEAD,
          });
          return { headFaulted, clockFaulted, headAfter, notices };
        });

        then(
          'the faulted tick reads a named retry, and keeps the clock',
          () => {
            expect(result.headFaulted.record.stalled).toEqual(false);
            expect(result.headFaulted.record.reason).toContain('retry:');
            expect(result.clockFaulted).toEqual(true);
          },
        );

        then(
          'the next tick that reads the seat marks it STALLED at once, the sender told',
          () => {
            expect(result.headAfter.record.status).toEqual('QUEUED');
            expect(result.headAfter.record.stalled).toEqual(true);
            expect(result.headAfter.record.reason).toContain('withheld 10m+');
            expect(result.notices).toHaveLength(1);
            expect(result.notices[0]).toContain('is STALLED');
          },
        );
      });
    },
  );

  given('[case13] a stalled head whose withheld clock is lost', () => {
    when('[t0] the clock file vanishes, and the say is still withheld', () => {
      const result = useThen('the mark stays', async () => {
        const { sceneDirs, context } = await genSceneStalled({
          slug: 'phone-stall-case13',
        });
        const notices: string[] = [];
        // .note = deliberate mutation: count each notice the mechanic is told from here on
        const sayOrig = context.sdkClone.say;
        context.sdkClone.say = async (call) => {
          if (call.clone === 'mechanic') notices.push(call.what);
          return sayOrig(call);
        };
        const headBefore = await getOneCopy({
          treeDir: sceneDirs.treeDir,
          clone: 'foreman',
          uuid: UUID_HEAD,
        });

        // a crash or a restore drops the clock; the next tick sees the say still withheld
        await fs.rm(`${headBefore.path}.withheld`);
        await runTick({ treeDir: sceneDirs.treeDir, context });

        const head = await getOneCopy({
          treeDir: sceneDirs.treeDir,
          clone: 'mechanic',
          uuid: UUID_HEAD,
        });
        const clock = await isWithheldClockPresent(sceneDirs);
        return { headBefore, head, clock, notices };
      });

      then('the head stays STALLED, its reason unchanged', () => {
        expect(result.headBefore.record.stalled).toEqual(true);
        expect(result.head.record.stalled).toEqual(true);
        expect(result.head.record.reason).toEqual(
          result.headBefore.record.reason,
        );
      });

      then('a clock is set again, and the sender is not told twice', () => {
        expect(result.clock).toEqual(true);
        expect(result.notices).toHaveLength(0);
      });
    });
  });

  given('[case14] a stalled head whose seat flaps dead, then withheld', () => {
    when('[t0] the seat reads DEAD for a tick, then withholds again', () => {
      const result = useThen('the bound is never restarted', async () => {
        const sceneDirs = await genScene({ slug: 'phone-stall-case14' });
        const scene: SceneOfSay = {
          verdict: 'withheld:input-region-dirty',
          spawnedAt: SPAWNED_STALE,
        };
        const notices: string[] = [];
        const context = asContext({
          gitRoot: sceneDirs.gitRoot,
          scene,
          notices,
          log: [],
        });
        await runTick({ treeDir: sceneDirs.treeDir, context });
        await setWithheldBackdated(sceneDirs);
        await runTick({ treeDir: sceneDirs.treeDir, context });

        // .note = deliberate mutation: the fake peer answers by the scene each tick reads
        scene.verdict = 'dead';
        await runTick({ treeDir: sceneDirs.treeDir, context });
        const headDead = await getOneCopy({
          treeDir: sceneDirs.treeDir,
          clone: 'mechanic',
          uuid: UUID_HEAD,
        });
        const clockDead = await isWithheldClockPresent(sceneDirs);

        scene.verdict = 'withheld:input-region-dirty';
        await runTick({ treeDir: sceneDirs.treeDir, context });
        const headBack = await getOneCopy({
          treeDir: sceneDirs.treeDir,
          clone: 'mechanic',
          uuid: UUID_HEAD,
        });
        return { headDead, clockDead, headBack, notices: [...notices] };
      });

      then('the dead tick reads the dead seat, its clock kept', () => {
        expect(result.headDead.record.stalled).toEqual(false);
        expect(result.headDead.record.reason).toContain('DEAD');
        expect(result.clockDead).toEqual(true);
      });

      then(
        'the withheld tick reads STALLED at once, with no fresh bound',
        () => {
          expect(result.headBack.record.status).toEqual('QUEUED');
          expect(result.headBack.record.stalled).toEqual(true);
          expect(result.headBack.record.reason).toContain('withheld 10m+');
        },
      );

      then(
        'the sender is told once per stall edge, so a flap repeats it',
        () => {
          const stalls = result.notices.filter((one) =>
            one.includes('is STALLED'),
          );
          expect(stalls).toHaveLength(2);
        },
      );
    });
  });

  given('[case15] a stalled head whose mirror to its sender was lost', () => {
    when('[t0] the sender copy reads plain QUEUED, then a tick runs', () => {
      const result = useThen('the mark is carried again', async () => {
        const { sceneDirs, context } = await genSceneStalled({
          slug: 'phone-stall-case15',
        });

        // the edge mirror never landed: the sender copy reads as it did before the stall
        const outStalled = await getOneCopy({
          treeDir: sceneDirs.treeDir,
          clone: 'mechanic',
          uuid: UUID_HEAD,
        });
        await daoPhoneMailbox.set({
          entry: outStalled,
          status: 'QUEUED',
          reason: 'peer input box reads as typed text',
          stalled: false,
        });
        await runTick({ treeDir: sceneDirs.treeDir, context });

        const outAfter = await getOneCopy({
          treeDir: sceneDirs.treeDir,
          clone: 'mechanic',
          uuid: UUID_HEAD,
        });
        return { outStalled, outAfter };
      });

      then('the sender copy reads STALLED again, with the stall reason', () => {
        expect(result.outStalled.record.stalled).toEqual(true);
        expect(result.outAfter.record.stalled).toEqual(true);
        expect(result.outAfter.record.reason).toEqual(
          result.outStalled.record.reason,
        );
      });
    });
  });

  given(
    '[case16] a trail left at the head by a withdraw, whose tick faults',
    () => {
      when('[t0] the head is withdrawn, then the roster read faults', () => {
        const result = useThen('the trail sheds its behind mark', async () => {
          const sceneDirs = await genScene({ slug: 'phone-stall-case16' });
          const scene: SceneOfSay = {
            verdict: 'withheld:input-region-dirty',
            spawnedAt: SPAWNED_STALE,
          };
          const context = asContext({
            gitRoot: sceneDirs.gitRoot,
            scene,
            notices: [],
            log: [],
          });
          await runTick({ treeDir: sceneDirs.treeDir, context });
          await setWithheldBackdated(sceneDirs);
          await runTick({ treeDir: sceneDirs.treeDir, context });
          await delPhoneText(
            {
              text: '7f3e9a02',
              self: asSelf({ treeDir: sceneDirs.treeDir, clone: 'mechanic' }),
            },
            context,
          );
          const trailBefore = await getOneCopy({
            treeDir: sceneDirs.treeDir,
            clone: 'mechanic',
            uuid: UUID_TRAIL,
          });

          // .note = deliberate mutation: the fake roster answers by the scene each tick reads
          scene.rosterFaults = true;
          await runTick({ treeDir: sceneDirs.treeDir, context });
          const trail = await getOneCopy({
            treeDir: sceneDirs.treeDir,
            clone: 'mechanic',
            uuid: UUID_TRAIL,
          });
          return { trailBefore, trail };
        });

        then('the trail was marked behind the head', () => {
          expect(result.trailBefore.record.stalled).toEqual(true);
          expect(result.trailBefore.record.reason).toMatch(/^behind /);
        });

        then(
          'the fault leaves it QUEUED and unmarked, never a stalled head',
          () => {
            expect(result.trail.record.status).toEqual('QUEUED');
            expect(result.trail.record.stalled).toEqual(false);
            expect(result.trail.record.reason).toContain('retry:');
          },
        );
      });
    },
  );

  given('[case17] a stall whose notice the sender pane withholds', () => {
    when('[t0] the head stalls while the mechanic pane is dirty', () => {
      const result = useThen(
        'the notice is lost, the thread is not',
        async () => {
          const sceneDirs = await genScene({ slug: 'phone-stall-case17' });
          const log: string[] = [];
          const context = asContext({
            gitRoot: sceneDirs.gitRoot,
            scene: {
              verdict: 'withheld:input-region-dirty',
              spawnedAt: SPAWNED_STALE,
            },
            notices: [],
            log,
          });

          // the sender pane withholds every say, the notice too
          // .note = deliberate mutation: the fake pane answers every say alike
          context.sdkClone.say = async () =>
            asSayRaw({ verdict: 'withheld:input-region-dirty' });
          await runTick({ treeDir: sceneDirs.treeDir, context });
          await setWithheldBackdated(sceneDirs);
          await runTick({ treeDir: sceneDirs.treeDir, context });
          const out = await getOneCopy({
            treeDir: sceneDirs.treeDir,
            clone: 'mechanic',
            uuid: UUID_HEAD,
          });
          return { out, log: [...log] };
        },
      );

      then('the daemon logs that the notice was not said, and why', () => {
        const lost = result.log.filter((one) =>
          one.startsWith(`notice for text ${UUID_HEAD} not said to`),
        );
        expect(lost).toHaveLength(1);
        expect(lost[0]).toContain('QUEUED');
      });

      then(
        'the sender thread still reads STALLED, its one source of truth',
        () => {
          expect(result.out.record.status).toEqual('QUEUED');
          expect(result.out.record.stalled).toEqual(true);
        },
      );
    });
  });

  given('[case18] a trail behind a stalled head whose mirror was lost', () => {
    when(
      '[t0] the trail sender copy reads plain QUEUED, then a tick runs',
      () => {
        const result = useThen('the behind mark is carried again', async () => {
          const { sceneDirs, context } = await genSceneStalled({
            slug: 'phone-stall-case18',
          });

          // the trail's edge mirror never landed: its sender copy reads as before the stall
          const outMarked = await getOneCopy({
            treeDir: sceneDirs.treeDir,
            clone: 'mechanic',
            uuid: UUID_TRAIL,
          });
          await daoPhoneMailbox.set({
            entry: outMarked,
            status: 'QUEUED',
            reason: null,
            stalled: false,
          });
          await runTick({ treeDir: sceneDirs.treeDir, context });

          const outAfter = await getOneCopy({
            treeDir: sceneDirs.treeDir,
            clone: 'mechanic',
            uuid: UUID_TRAIL,
          });
          return { outMarked, outAfter };
        });

        then('the trail sender copy reads behind the head again', () => {
          expect(result.outMarked.record.stalled).toEqual(true);
          expect(result.outAfter.record.stalled).toEqual(true);
          expect(result.outAfter.record.reason).toEqual('behind 7f3e9a02');
        });
      },
    );
  });

  given(
    '[case19] a head withheld past the bound whose install read faults',
    () => {
      when(
        '[t0] the tree rhachet install can not be read at the escalation',
        () => {
          const result = useThen('it stalls, the cause unread', async () => {
            const sceneDirs = await genScene({ slug: 'phone-stall-case19' });
            const log: string[] = [];
            const context = asContext({
              gitRoot: sceneDirs.gitRoot,
              scene: {
                verdict: 'withheld:input-region-dirty',
                spawnedAt: SPAWNED_STALE,
              },
              notices: [],
              log,
            });

            // .note = deliberate mutation: the fake install read fails, as a disk fault would
            context.sdkClone.getOneInstall = async () => {
              throw new MalfunctionError('install read failed', {
                code: 'EIO',
              });
            };
            await runTick({ treeDir: sceneDirs.treeDir, context });
            await setWithheldBackdated(sceneDirs);
            await runTick({ treeDir: sceneDirs.treeDir, context });
            const out = await getOneCopy({
              treeDir: sceneDirs.treeDir,
              clone: 'mechanic',
              uuid: UUID_HEAD,
            });
            return { out };
          });

          then('the sender reads it STALLED, with the host age unread', () => {
            expect(result.out.record.status).toEqual('QUEUED');
            expect(result.out.record.stalled).toEqual(true);
            expect(result.out.record.reason).toContain('suspect: unread');
          });
        },
      );
    },
  );

  given(
    '[case12] a stalled head lands, and the text behind it is withheld in turn',
    () => {
      when('[t0] the peer takes the head, then withholds the next text', () => {
        const result = useThen(
          'the next text starts its own clock',
          async () => {
            const { sceneDirs, context } = await genSceneStalled({
              slug: 'phone-stall-case12',
            });
            const headStalled = await getOneCopy({
              treeDir: sceneDirs.treeDir,
              clone: 'foreman',
              uuid: UUID_HEAD,
            });

            // the peer takes the head alone; every later say is withheld again
            // .note = deliberate mutation: the fake peer answers each say by its words
            const sayOrig = context.sdkClone.say;
            context.sdkClone.say = async (call) =>
              call.clone === 'foreman' &&
              call.what.includes('text me when green')
                ? asSayRaw({ verdict: 'released' })
                : sayOrig(call);
            const before = Date.now();
            await runTick({ treeDir: sceneDirs.treeDir, context });
            await runTick({ treeDir: sceneDirs.treeDir, context });

            const head = await getOneCopy({
              treeDir: sceneDirs.treeDir,
              clone: 'mechanic',
              uuid: UUID_HEAD,
            });
            const trail = await getOneCopy({
              treeDir: sceneDirs.treeDir,
              clone: 'mechanic',
              uuid: UUID_TRAIL,
            });
            const trailIn = await getOneCopy({
              treeDir: sceneDirs.treeDir,
              clone: 'foreman',
              uuid: UUID_TRAIL,
            });
            const clockHead = await isFilePresent({
              path: `${headStalled.path}.withheld`,
            });
            const clockTrail = await fs.stat(`${trailIn.path}.withheld`);
            return { head, trail, clockHead, clockTrail, before };
          },
        );

        then('the head lands, its clock gone', () => {
          expect(result.head.record.status).toEqual('DELIVERED');
          expect(result.head.record.stalled).toEqual(false);
          expect(result.clockHead).toEqual(false);
        });

        then('the next text sheds its behind mark and waits, unmarked', () => {
          expect(result.trail.record.status).toEqual('QUEUED');
          expect(result.trail.record.stalled).toEqual(false);
          expect(result.trail.record.reason).toEqual(
            'peer input box reads as typed text',
          );
        });

        then('the next text starts a fresh clock of its own', () => {
          expect(result.clockTrail.mtimeMs).toBeGreaterThanOrEqual(
            result.before - 1000,
          );
        });
      });
    },
  );
});
