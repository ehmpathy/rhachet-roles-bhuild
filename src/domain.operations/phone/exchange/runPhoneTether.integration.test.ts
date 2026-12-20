import { existsSync, promises as fs } from 'fs';
import { MalfunctionError } from 'helpful-errors';
import { join } from 'path';
import { genTempDir, given, then, useThen, when } from 'test-fns';

import { getAllPhoneMailboxEntries } from '@src/.test/utils/getAllPhoneMailboxEntries';
import { daoPhoneSpool } from '@src/access/daos/daoPhoneSpool';
import { genSdkPhoneGrove } from '@src/access/sdks/sdkPhoneGrove';
import { PhoneTextRecord } from '@src/domain.objects/phone/PhoneTextRecord';

import type { PhoneExchangeContext } from './PhoneExchangeContext';
import { type PhoneTetherSpans, runPhoneTether } from './runPhoneTether';

const LAPTOP = 'pop-os';
const GROVE_A = 'grove-sandpine-v20260901';
const GROVE_B = 'grove-sandpine-v20261119';
const GROVE_C = 'grove-sandpine-v20261201';
const TREE = 'notebook.direction.sandpine-ktlo';
const TREE_CREW = 'svc-lessons.beav.feat-book-a-lesson';
const SERIAL_DIRECTOR = '4c1e8b27-9a0f-4d2e-8b31-6f7a0c5d2e19';
const UUID_1 = '7f3e9a02-41c6-4b0e-9d2a-0c5e8f1a3b77';
const UUID_2 = '1a2b3c4d-5e6f-4a1b-8c2d-3e4f5a6b7c8d';
const UUID_TORN = '9c8b7a6d-5e4f-4321-8abc-def012345678';

/**
 * .what = spans short enough for a test: a beat each 200ms, a redial from 100ms to 400ms
 */
const SPANS: PhoneTetherSpans = {
  heartbeatMs: 200,
  scanMs: 50,
  redialMinMs: 100,
  redialMaxMs: 400,
  quietBeats: 3,
};

/**
 * .what = waits until a check passes, or fails loud after a bound
 */
const waitUntil = async (
  check: () => boolean | Promise<boolean>,
  boundMs = 10_000,
): Promise<void> => {
  const until = Date.now() + boundMs;
  while (!(await check())) {
    if (Date.now() > until)
      throw new MalfunctionError('the check did not pass in time', {
        boundMs,
        hint: 'read the log lines and the spool the scene captured for the step that stalled; on a loaded grove, widen boundMs',
      });
    await new Promise((done) => setTimeout(done, 25));
  }
};

/**
 * .what = a laptop tree with one seat, a forest of two groves, a spool per grove, and a stub ssh
 *         that runs the tether's remote command against that grove's spool; grove B is down
 * .why = the tether runs the real reader over real pipes; only the second grove is stood in
 */
const genScene = async (input: { slug: string }) => {
  const root = genTempDir({ slug: input.slug });

  // the laptop tree, where the director seat sits
  const gitRoot = join(root, 'git');
  const treeDir = join(gitRoot, 'sandpine', '_worktrees', TREE);
  await fs.mkdir(treeDir, { recursive: true });
  await fs.writeFile(join(treeDir, '.git'), 'gitdir: elsewhere\n');

  // the forest: both groves, each by its own alias
  const forestDir = join(root, 'forest');
  await fs.mkdir(join(forestDir, 'groves'), { recursive: true });
  for (const [grove, alias] of [
    [GROVE_A, 'alias-a'],
    [GROVE_B, 'alias-b'],
    [GROVE_C, 'alias-c'],
  ] as const)
    await fs.writeFile(
      join(forestDir, 'groves', `${grove}.json`),
      JSON.stringify({ name: grove, sshAlias: alias }),
    );

  // the stub ssh: grove A runs the command on its spool; grove B times out, as ssh does; grove C
  // answers, but its login shell has no node, as a fresh grove may not
  const spoolA = join(root, 'spool-a');
  const sshBin = join(root, 'ssh');
  await fs.writeFile(
    sshBin,
    [
      '#!/usr/bin/env bash',
      'while [ "$1" = "-o" ]; do shift 2; done',
      'alias="$1"; shift',
      'case "$alias" in',
      `  alias-a) export PHONE_SPOOL_DIR='${spoolA}' ;;`,
      `  alias-b) echo "ssh: connect to host ${GROVE_B} port 22: Connection timed out" >&2; exit 255 ;;`,
      '  alias-c) echo "bash: line 1: node: command not found" >&2; exit 127 ;;',
      'esac',
      'exec bash -c "$1"',
      '',
    ].join('\n'),
  );
  await fs.chmod(sshBin, 0o755);

  const logs: string[] = [];
  const sdkGrove = genSdkPhoneGrove({ sshBin, forestDir });
  const context: PhoneExchangeContext = {
    gitRoot,
    forestDir,
    spoolDir: join(root, 'spool-laptop'),
    groveSelf: LAPTOP,
    sdkClone: {
      getAllClones: async () => [
        { serial: SERIAL_DIRECTOR, slug: 'director', reachState: 'LIVE' },
      ],
      say: async () => ({ exitCode: 0, stdout: '{}', stderr: '' }),
    },
    sdkGrove: {
      call: async () => ({ outcome: 'SET' }),
    },
    sdkTether: { open: sdkGrove.tether },
    sdkGroveList: { getAll: async () => ({ groves: [], unreadable: [] }) },
    sdkTreeDaemon: { gen: async () => ({}) },
    log: (line) => logs.push(line),
  };
  const dirTreeA = join(spoolA, `grove=${LAPTOP}`, `tree=${TREE}`);
  const getInbox = () =>
    getAllPhoneMailboxEntries({ treeDir, clone: 'director' });
  return { treeDir, spoolA, dirTreeA, context, logs, getInbox };
};

/**
 * .what = spools one text on grove A for the laptop director, as the crew's `phone.text set` does
 */
const spool = (input: { spoolDir: string; uuid: string }) =>
  daoPhoneSpool.gen({
    spoolDir: input.spoolDir,
    grove: LAPTOP,
    tree: TREE,
    record: new PhoneTextRecord({
      uuid: input.uuid,
      way: 'in',
      group: null,
      re: null,
      from: `phone://grove=${GROVE_A}/tree=${TREE_CREW}/clone=mechanic`,
      to: `phone://grove=${LAPTOP}/tree=${TREE}/clone=director`,
      what: 'pr is green',
      status: 'QUEUED',
      reason: null,
    }),
  });

describe('runPhoneTether', () => {
  given(
    '[case1] two groves: A has a text and a torn entry, B is down (C5, C6)',
    () => {
      when('[t0] a tether runs to each, then a text lands on A live', () => {
        const result = useThen('A delivers while B redials', async () => {
          const scene = await genScene({ slug: 'phone-tether-c1' });
          await spool({ spoolDir: scene.spoolA, uuid: UUID_1 });
          await fs.writeFile(
            join(scene.dirTreeA, `${UUID_TORN}.json`),
            '{"v":',
          );

          // a tether to each grove, side by side, as the exchange runs them
          const control = { isStopped: false };
          const runs = Array.from([GROVE_A, GROVE_B], (grove) =>
            runPhoneTether({ grove, control, spans: SPANS }, scene.context),
          );
          await waitUntil(() =>
            existsSync(join(scene.dirTreeA, `${UUID_1}.receipt.json`)),
          );

          // a text that lands after the catch-up comes down at once
          await spool({ spoolDir: scene.spoolA, uuid: UUID_2 });
          await waitUntil(() =>
            existsSync(join(scene.dirTreeA, `${UUID_2}.receipt.json`)),
          );
          await waitUntil(
            () =>
              scene.logs.filter((line) =>
                line.startsWith(`${GROVE_B}: no answer`),
              ).length >= 3,
          );
          control.isStopped = true;
          await Promise.all(runs);
          return {
            logs: scene.logs,
            inbox: await scene.getInbox(),
            names: await fs.readdir(scene.dirTreeA),
          };
        });

        then('both texts land in the director inbox', () => {
          expect(
            Array.from(result.inbox, (entry) => entry.record.uuid).sort(),
          ).toEqual([UUID_1, UUID_2].sort());
        });

        then('the torn entry stays in the spool, never acked (C6)', () => {
          expect(result.names).toContain(`${UUID_TORN}.offered.json`);
          expect(result.names).not.toContain(`${UUID_1}.offered.json`);
          expect(result.names).not.toContain(`${UUID_2}.offered.json`);
        });

        then('the open line tallies the catch-up scan', () => {
          expect(result.logs).toContain(
            `${GROVE_A}: tether open; scan found 2 entries: 1 kept, 1 unreadable left in place`,
          );
        });

        then('the live text is logged as kept', () => {
          expect(result.logs).toContain(
            `${GROVE_A}: text ${UUID_2} kept for ${TREE}`,
          );
        });

        then('grove B is redialed with its cause and its cures (C5)', () => {
          const lines = result.logs.filter((line) =>
            line.startsWith(`${GROVE_B}: no answer`),
          );
          expect(lines[0]).toContain('Connection timed out');
          expect(lines[0]).toContain(`rhx git.grove.wake ${GROVE_B}`);
        });

        then('each tether says it closed once stopped', () => {
          expect(result.logs).toContain(`${GROVE_A}: tether closed`);
          expect(result.logs).toContain(`${GROVE_B}: tether closed`);
        });
      });
    },
  );

  given(
    '[case1b] a grove that answers, but whose reader can not start (no node)',
    () => {
      when('[t0] a tether runs to it', () => {
        const result = useThen('it redials, with the reader cure', async () => {
          const scene = await genScene({ slug: 'phone-tether-c1b' });
          const control = { isStopped: false };
          const run = runPhoneTether(
            { grove: GROVE_C, control, spans: SPANS },
            scene.context,
          );
          await waitUntil(
            () =>
              scene.logs.filter((line) => line.startsWith(`${GROVE_C}: `))
                .length >= 2,
          );
          control.isStopped = true;
          await run;
          return { logs: scene.logs };
        });

        then(
          'the line says the grove answered, and names the reader cure',
          () => {
            const line = result.logs.find((one) =>
              one.startsWith(`${GROVE_C}: `),
            );
            expect(line).toContain(
              `${GROVE_C}: answered, but its reader did not start`,
            );
            expect(line).toContain('node: command not found');
            expect(line).toContain(`install node on ${GROVE_C}`);
            expect(line).toMatchSnapshot();
          },
        );

        then('it is never told it gave no answer, nor to wake it', () => {
          const lines = result.logs.filter((one) =>
            one.startsWith(`${GROVE_C}: `),
          );
          expect(lines.some((one) => one.includes('no answer'))).toBe(false);
          expect(lines.some((one) => one.includes('git.grove.wake'))).toBe(
            false,
          );
        });
      });
    },
  );

  given('[case2] the ack of a kept text is lost on the way up (E5)', () => {
    when('[t0] the first tether dies before its ack lands', () => {
      const result = useThen('the redial offers it again', async () => {
        const scene = await genScene({ slug: 'phone-tether-c2' });
        await spool({ spoolDir: scene.spoolA, uuid: UUID_1 });

        // the first life drops its ack and dies once the entry is taken; each later life is whole
        const lives = { count: 0 };
        const openReal = scene.context.sdkTether.open;
        const context: PhoneExchangeContext = {
          ...scene.context,
          sdkTether: {
            open: async (input) => {
              lives.count += 1;
              if (lives.count > 1) return openReal(input);
              const tether = await openReal(input);
              return {
                ...tether,
                ack: () => tether.close(),
              };
            },
          },
        };
        const control = { isStopped: false };
        const run = runPhoneTether(
          { grove: GROVE_A, control, spans: SPANS },
          context,
        );
        await waitUntil(() =>
          existsSync(join(scene.dirTreeA, `${UUID_1}.receipt.json`)),
        );
        control.isStopped = true;
        await run;
        return {
          lives: lives.count,
          inbox: await scene.getInbox(),
          names: await fs.readdir(scene.dirTreeA),
          logs: scene.logs,
        };
      });

      then('a second tether was dialed', () => {
        expect(result.lives).toBeGreaterThanOrEqual(2);
      });

      then('the text sits in the inbox once', () => {
        expect(result.inbox).toHaveLength(1);
        expect(result.inbox[0]?.record.uuid).toEqual(UUID_1);
      });

      then('the grove has the receipt, and the entry is gone', () => {
        expect(result.names).toContain(`${UUID_1}.receipt.json`);
        expect(result.names).not.toContain(`${UUID_1}.offered.json`);
      });

      then('the lost tether is logged, with its redial', () => {
        expect(
          result.logs.some(
            (line) =>
              line.startsWith(`${GROVE_A}: tether lost`) &&
              line.includes('redial in'),
          ),
        ).toBe(true);
      });
    });
  });

  given('[case3] the take of a scanned entry throws', () => {
    when('[t0] the tree daemon can not be woken', () => {
      const result = useThen('the entry is left unacked', async () => {
        const scene = await genScene({ slug: 'phone-tether-c3' });
        await spool({ spoolDir: scene.spoolA, uuid: UUID_1 });
        const context: PhoneExchangeContext = {
          ...scene.context,
          sdkTreeDaemon: {
            gen: async () => {
              throw new MalfunctionError('the daemon did not surface');
            },
          },
        };
        const control = { isStopped: false };
        const run = runPhoneTether(
          { grove: GROVE_A, control, spans: SPANS },
          context,
        );
        await waitUntil(() =>
          scene.logs.some((line) => line.startsWith(`${GROVE_A}: tether open`)),
        );
        control.isStopped = true;
        await run;
        return {
          logs: scene.logs,
          names: await fs.readdir(scene.dirTreeA),
        };
      });

      then('the open line still sums: the entry is named not taken', () => {
        expect(result.logs).toContain(
          `${GROVE_A}: tether open; scan found 1 entry: 1 not taken, offered again on this tether`,
        );
      });

      then('the fault is named for that text, with its cause', () => {
        expect(
          result.logs.some(
            (line) =>
              line.startsWith(`${GROVE_A}: text ${UUID_1} not taken`) &&
              line.includes('the daemon did not surface'),
          ),
        ).toBe(true);
      });

      then('the entry stays in the spool, unacked', () => {
        expect(result.names).toContain(`${UUID_1}.offered.json`);
      });
    });

    when(
      '[t1] the wake throws once, then works, on a tether that stays up',
      () => {
        const result = useThen(
          'the same tether takes it on the offer after',
          async () => {
            const scene = await genScene({ slug: 'phone-tether-c3-t1' });
            await spool({ spoolDir: scene.spoolA, uuid: UUID_1 });
            const wakes = { count: 0 };
            const lives = { count: 0 };
            const openReal = scene.context.sdkTether.open;
            const context: PhoneExchangeContext = {
              ...scene.context,
              sdkTether: {
                open: async (input) => {
                  lives.count += 1;
                  return openReal(input);
                },
              },
              sdkTreeDaemon: {
                gen: async () => {
                  wakes.count += 1;
                  if (wakes.count === 1)
                    throw new MalfunctionError('the daemon did not surface');
                },
              },
            };
            const control = { isStopped: false };
            const run = runPhoneTether(
              { grove: GROVE_A, control, spans: SPANS },
              context,
            );
            await waitUntil(() =>
              existsSync(join(scene.dirTreeA, `${UUID_1}.receipt.json`)),
            );
            control.isStopped = true;
            await run;
            return {
              lives: lives.count,
              wakes: wakes.count,
              inbox: await scene.getInbox(),
            };
          },
        );

        then('no redial was needed: one tether took it', () => {
          expect(result.lives).toEqual(1);
        });

        then('the wake ran twice: the fault, then the take', () => {
          expect(result.wakes).toEqual(2);
        });

        then('the text sits in the inbox once', () => {
          expect(result.inbox).toHaveLength(1);
        });
      },
    );
  });
});
