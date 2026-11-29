import { spawnSync } from 'child_process';
import fs from 'fs';
import { ConstraintError, MalfunctionError } from 'helpful-errors';
import os from 'os';
import path from 'path';
import { given, then, useBeforeAll, when } from 'test-fns';

/**
 * .what = clamps the dispatcher's Stop hook, stop.radio-held-reminder.sh: its stdout is the stock
 *         `radio.task.queue get --when hook.onStop` line, byte for byte, for each record status; it
 *         starts no node with no queued record; a kept verdict serves a repeat stop by builtins; a
 *         changed record, or a clock past the bound, is read again; a record this worktree can move that
 *         is past 30 min blocks the stop (exit 2), and one that awaits a human with its ask on file
 *         never does
 * .why  = the stock command loads the whole radioTaskQueue cli, so a loaded box timed the stop out at
 *         its 10 s cut; this suite proves the cure keeps the stock bytes and prices it
 *
 * .note = the hook runs the built module (dist/contract/cli/radioTaskHeldReminder.js) through this
 *         repo's self link, node_modules/rhachet-roles-bhuild; run `npm run build` first
 * .note = each case runs in a temp project (its .behavior has the fixture records) under a temp HOME
 *         (no radio.uses gate files); the hook keeps its verdict under <repo>/.agent/.cache keyed by
 *         its cwd, so scenes never share one
 * .note = most thens build their own scene: each run of the hook can keep a verdict for its cwd, so a
 *         scene shared at the given would let one then warm the cache for the next. a given that
 *         walks one scene across its whens ([case3]) builds it at the given, on purpose
 */

const HOOK = path.join(__dirname, 'stop.radio-held-reminder.sh');
const HOOK_REL_ROLE =
  '.agent/repo=bhuild/role=dispatcher/inits/claude.hooks/stop.radio-held-reminder.sh';
const REPO_ROOT = path.join(__dirname, '../../../../..');
const PKG = fs.realpathSync(
  path.join(REPO_ROOT, 'node_modules', 'rhachet-roles-bhuild'),
);
const MOD = path.join(PKG, 'dist/contract/cli/radioTaskHeldReminder.js');
const CACHE_ROOT = path.join(
  REPO_ROOT,
  '.agent/.cache/repo=bhuild/role=dispatcher/hook=stop.radio-held-reminder',
);
const asText = (v: Buffer | string | null | undefined): string =>
  (v ?? '').toString();

/**
 * .what = the bytes a seat reads from one hook run, the scene dir masked, for a snapshot
 * .why = cpu and wall vary per run; the exit and both streams are the contract
 */
const asHookSnap = (input: {
  hook: { status: number; stdout: string; stderr: string };
  proj: string;
}): { status: number; stdout: string; stderr: string } => ({
  status: input.hook.status,
  stdout: input.hook.stdout.split(input.proj).join('<proj>'),
  stderr: input.hook.stderr.split(input.proj).join('<proj>'),
});

const dirs: string[] = [];
const genTempDir = (input: { slug: string }): string => {
  const dir = fs.realpathSync(
    fs.mkdtempSync(path.join(os.tmpdir(), `radio-reminder-${input.slug}-`)),
  );
  dirs.push(dir); // .note = deliberate mutation: the suite's own cleanup list, read once in afterAll
  return dir;
};
beforeAll(() => {
  // the hook runs the built module; an absent build is a loud constraint, never a skip
  if (!fs.existsSync(MOD))
    throw new ConstraintError('the built module is absent', {
      module: MOD,
      hint: 'run npm run build',
    });
});
afterAll(() => {
  dirs.forEach((dir) => {
    fs.rmSync(dir, { recursive: true, force: true });
    fs.rmSync(path.join(CACHE_ROOT, dir.split('/').join('%')), {
      recursive: true,
      force: true,
    });
  });
});

type AskFields = {
  ownerSeat?: string;
  awaitingHuman?: string;
  askRef?: string;
};
const asRecordJson = (
  input: {
    key: string;
    seq: number;
    status: 'QUEUED' | 'DELIVERED' | 'DROPPED';
    reason?: string | null;
  } & AskFields,
): string =>
  JSON.stringify(
    {
      key: input.key,
      kind: 'create',
      repo: { owner: 'sandpine', name: 'svc-lessons' },
      exid: null,
      title: `fixture task ${input.key}`,
      description: 'a fixture queued record',
      status: null,
      via: 'gh.issues',
      auth: null,
      idem: null,
      heldSeq: input.seq,
      recordStatus: input.status,
      reason: input.reason ?? null,
      deliveredExid: input.status === 'DELIVERED' ? '1' : null,
      // the stamp, only where a case names it (a record a prior version wrote has none)
      ...(input.ownerSeat !== undefined ? { ownerSeat: input.ownerSeat } : {}),
      ...(input.awaitingHuman !== undefined
        ? { awaitingHuman: input.awaitingHuman }
        : {}),
      ...(input.askRef !== undefined ? { askRef: input.askRef } : {}),
    },
    null,
    2,
  ) + '\n';

/**
 * .what = a temp project and home; the hook (or the stock command) run in it under bash, with the
 *         cpu of its children read by `times`
 */
const genScene = () => {
  const proj = genTempDir({ slug: 'proj' });
  const home = genTempDir({ slug: 'home' });
  const putRecord = (
    input: Parameters<typeof asRecordJson>[0] & {
      route?: string;
      mtimeAgoMin?: number;
      ageMin?: number; // the age file's heldAt, this many minutes ago
    },
  ) => {
    const dir = input.route
      ? path.join(proj, '.behavior', input.route, '.radio')
      : path.join(proj, '.behavior', '.radio');
    fs.mkdirSync(dir, { recursive: true });
    const file = path.join(dir, `record.${input.key}.json`);
    fs.writeFileSync(file, asRecordJson(input));
    if (input.mtimeAgoMin !== undefined) {
      const at = new Date(Date.now() - input.mtimeAgoMin * 60_000);
      fs.utimesSync(file, at, at);
    }
    if (input.ageMin !== undefined) {
      const ageDir = path.join(dir, '.held');
      fs.mkdirSync(ageDir, { recursive: true });
      fs.writeFileSync(
        path.join(ageDir, `${input.key}.json`),
        JSON.stringify({
          heldAt: new Date(Date.now() - input.ageMin * 60_000).toISOString(),
        }),
      );
    }
  };
  const runBash = (input: {
    command: string;
    env?: Record<string, string>;
  }) => {
    const t0 = process.hrtime.bigint();
    const res = spawnSync(
      'bash',
      ['-c', `${input.command}\nrc=$?\ntimes 1>&2\nexit $rc`],
      {
        cwd: proj,
        env: {
          PATH: process.env.PATH ?? '/usr/bin:/bin',
          HOME: home,
          ...input.env,
        },
      },
    );
    const wall = Number((process.hrtime.bigint() - t0) / 1_000_000n);
    const lines = asText(res.stderr).trim().split('\n');
    // the second `times` line: the user and sys cpu of the reaped children; unread is a fault,
    // never a cpu of -1 that a `< 40` bound would pass
    const match = (lines[lines.length - 1] ?? '').match(
      /(\d+)m([\d.]+)s (\d+)m([\d.]+)s/,
    );
    if (!match)
      throw new MalfunctionError('the child cpu could not be read', {
        stderr: asText(res.stderr),
      });
    const cpu = Math.round(
      (Number(match[1]) * 60 +
        Number(match[2]) +
        Number(match[3]) * 60 +
        Number(match[4])) *
        1000,
    );
    return {
      stdout: asText(res.stdout),
      status: res.status ?? -1,
      cpu,
      wall,
      stderr: lines.slice(0, -2).join('\n'),
    };
  };
  const runHook = (input: { env?: Record<string, string> } = {}) =>
    runBash({ command: `bash ${JSON.stringify(HOOK)}`, env: input.env });
  const runStock = () =>
    runBash({
      command: `node -e ${JSON.stringify(`import(${JSON.stringify(path.join(PKG, 'dist/contract/cli/index.js'))}).then(m => m.cli.radioTaskQueue())`)} -- get --when hook.onStop`,
    });
  return { proj, putRecord, runBash, runHook, runStock };
};

const getPercentile = (input: { values: number[]; q: number }): number => {
  const sorted = [...input.values].sort((a, b) => a - b);
  return sorted[Math.max(0, Math.ceil(input.q * sorted.length) - 1)]!;
};

/**
 * .what = the cpu and wall p50/p95 of a set of runs, as the PRICE lines print them
 */
const asPriceText = (input: {
  runs: { cpu: number; wall: number }[];
}): string => {
  const cpu = input.runs.map((run) => run.cpu);
  const wall = input.runs.map((run) => run.wall);
  return `cpu p50/p95 ${getPercentile({ values: cpu, q: 0.5 })}/${getPercentile({ values: cpu, q: 0.95 })} ms · wall p50/p95 ${getPercentile({ values: wall, q: 0.5 })}/${getPercentile({ values: wall, q: 0.95 })} ms`;
};

describe('stop.radio-held-reminder: the stock stop reminder, from the local records alone', () => {
  given('[case1] a project with no record', () => {
    when('[t0] the hook runs at Stop', () => {
      then(
        'it prints naught, exits 0, and starts no node (as the stock prints naught)',
        () => {
          const scene = genScene();
          const hook = scene.runHook();
          expect(hook.status).toEqual(0);
          expect(hook.stdout).toEqual('');
          expect(hook.stdout).toEqual(scene.runStock().stdout);
          expect(hook.cpu).toBeLessThan(40);
          expect(asHookSnap({ hook, proj: scene.proj })).toMatchSnapshot();
        },
      );
    });
  });

  given(
    '[case2] a project whose records are all settled (one delivered, one dropped in a route)',
    () => {
      when('[t0] the hook runs at Stop', () => {
        then(
          'it prints naught and starts no node, as the stock prints naught',
          () => {
            const scene = genScene();
            scene.putRecord({
              key: 'a1b2c3d4e5f60001',
              seq: 1,
              status: 'DELIVERED',
            });
            scene.putRecord({
              key: 'a1b2c3d4e5f60002',
              seq: 2,
              status: 'DROPPED',
              route: 'v2026_11_28.fixture',
            });
            const hook = scene.runHook();
            expect(hook.status).toEqual(0);
            expect(hook.stdout).toEqual('');
            expect(hook.stdout).toEqual(scene.runStock().stdout);
            expect(hook.cpu).toBeLessThan(40);
            expect(asHookSnap({ hook, proj: scene.proj })).toMatchSnapshot();
          },
        );
      });
    },
  );

  given(
    '[case3] a project with queued records (one at home, one in a route with a set-aside fault)',
    () => {
      const scene = genScene();
      scene.putRecord({ key: 'a1b2c3d4e5f60003', seq: 3, status: 'QUEUED' });
      scene.putRecord({
        key: 'a1b2c3d4e5f60004',
        seq: 4,
        status: 'QUEUED',
        reason: 'upstream:access',
        route: 'v2026_11_28.fixture',
      });
      scene.putRecord({ key: 'a1b2c3d4e5f60005', seq: 5, status: 'DELIVERED' });
      when('[t0] the hook runs cold (no kept verdict), then again', () => {
        then(
          'its stdout is the stock bytes, both times; the repeat starts no node',
          () => {
            const stock = scene.runStock();
            expect(stock.stdout).toContain('"systemMessage"');
            const cold = scene.runHook();
            expect(cold.stderr).toEqual('');
            expect(cold.status).toEqual(0);
            expect(cold.stdout).toEqual(stock.stdout);
            expect(
              asHookSnap({ hook: cold, proj: scene.proj }),
            ).toMatchSnapshot(); // the fresh stock line, as the seat reads it
            const warm = scene.runHook();
            expect(warm.status).toEqual(0);
            expect(warm.stdout).toEqual(stock.stdout);
            expect(warm.cpu).toBeLessThan(40);
          },
        );
      });
      when('[t1] a queued record is dropped after the verdict was kept', () => {
        then(
          'the hook reads the records again: its stdout follows the stock',
          () => {
            scene.runHook();
            scene.putRecord({
              key: 'a1b2c3d4e5f60003',
              seq: 3,
              status: 'DROPPED',
            });
            const hook = scene.runHook();
            expect(hook.status).toEqual(0);
            expect(hook.stdout).toEqual(scene.runStock().stdout);
          },
        );
      });
    },
  );

  given(
    '[case4] the role form: cwd is the project root and the hook is named by the role view path',
    () => {
      when('[t0] the hook runs by its relative path', () => {
        then(
          'it finds the package from an absolute root: the stock bytes, no crash',
          () => {
            const scene = genScene();
            // the project links the hook dir and node_modules, so the relative path resolves as in a seat
            const hookDirRel = path.dirname(HOOK_REL_ROLE);
            fs.mkdirSync(path.join(scene.proj, path.dirname(hookDirRel)), {
              recursive: true,
            });
            fs.symlinkSync(__dirname, path.join(scene.proj, hookDirRel));
            fs.symlinkSync(
              path.join(REPO_ROOT, 'node_modules'),
              path.join(scene.proj, 'node_modules'),
            );
            scene.putRecord({
              key: 'a1b2c3d4e5f60007',
              seq: 7,
              status: 'QUEUED',
            });
            const hook = scene.runBash({
              command: `bash ${HOOK_REL_ROLE}`,
              env: { RADIO_HELD_REMINDER_CACHE: '0' },
            });
            expect(hook.stderr).toEqual('');
            expect(hook.status).toEqual(0);
            expect(hook.stdout).toEqual(scene.runStock().stdout);
            expect(hook.stdout).toContain('"systemMessage"');
          },
        );
      });
    },
  );

  given('[case5] a seat whose package has no build (dist absent)', () => {
    when('[t0] the hook runs with a queued record', () => {
      then(
        'it exits 2 with a ConstraintError that names the absent module and the fix',
        () => {
          const scene = genScene();
          const hookDirRel = path.dirname(HOOK_REL_ROLE);
          fs.mkdirSync(path.join(scene.proj, path.dirname(hookDirRel)), {
            recursive: true,
          });
          fs.symlinkSync(__dirname, path.join(scene.proj, hookDirRel));
          scene.putRecord({
            key: 'a1b2c3d4e5f60008',
            seq: 8,
            status: 'QUEUED',
          });
          const hook = scene.runBash({ command: `bash ${HOOK_REL_ROLE}` });
          expect(hook.status).toEqual(2);
          expect(hook.stdout).toEqual('');
          expect(hook.stderr).toContain(
            '✋ ConstraintError: the queued radio records were not read',
          );
          expect(hook.stderr).toContain(
            `unloadable: ${scene.proj}/node_modules/rhachet-roles-bhuild/dist/contract/cli/radioTaskHeldReminder.js`,
          );
          expect(hook.stderr).toContain(
            "fix: install the repo's deps — pnpm install",
          );
          // the whole block, as the seat reads it; the scene dir masked
          expect(
            hook.stderr.split(scene.proj).join('<proj>'),
          ).toMatchSnapshot();
        },
      );
    });
    when('[t1] the hook runs with no queued record', () => {
      then('it exits 0, silent: no record, no package read', () => {
        const scene = genScene();
        const hookDirRel = path.dirname(HOOK_REL_ROLE);
        fs.mkdirSync(path.join(scene.proj, path.dirname(hookDirRel)), {
          recursive: true,
        });
        fs.symlinkSync(__dirname, path.join(scene.proj, hookDirRel));
        const hook = scene.runBash({ command: `bash ${HOOK_REL_ROLE}` });
        expect(hook.status).toEqual(0);
        expect(hook.stderr).toEqual('');
      });
    });
  });

  given(
    '[case6] the price: 10 cold and 10 warm runs on one queued record, beside 5 stock runs',
    () => {
      when('[t0] each runs', () => {
        then('cold cpu is a fraction of the stock; warm is builtins', () => {
          const scene = genScene();
          scene.putRecord({
            key: 'a1b2c3d4e5f60006',
            seq: 6,
            status: 'QUEUED',
          });
          const stock = Array.from({ length: 5 }, () => scene.runStock());
          const cold = Array.from({ length: 10 }, () =>
            scene.runHook({ env: { RADIO_HELD_REMINDER_CACHE: '0' } }),
          );
          scene.runHook();
          const warm = Array.from({ length: 10 }, () => scene.runHook());
          [...cold, ...warm].forEach((run) =>
            expect(run.stdout).toEqual(stock[0]!.stdout),
          );
          console.log(
            `PRICE load1 ${os.loadavg()[0]?.toFixed(1)} on ${os.cpus().length} cores · stock (n5) ${asPriceText({ runs: stock })} · cold (n10) ${asPriceText({ runs: cold })} · warm (n10) ${asPriceText({ runs: warm })}`,
          );
          expect(
            getPercentile({ values: cold.map((r) => r.cpu), q: 0.5 }),
          ).toBeLessThan(
            getPercentile({ values: stock.map((r) => r.cpu), q: 0.5 }),
          );
          expect(
            getPercentile({ values: warm.map((r) => r.cpu), q: 0.95 }),
          ).toBeLessThan(40);
        });
      });
    },
  );
});

describe('stop.radio-held-reminder: the 30 min bound blocks the stop where this worktree can move the record', () => {
  given(
    '[case7] a record queued 31 min, no fault on record, at a shut gate, owned by seat1',
    () => {
      when('[t0] the hook runs at Stop', () => {
        then(
          'it exits 2: its age, owner, and the drain command on stderr; the repeat blocks from the kept verdict',
          () => {
            const scene = genScene();
            scene.putRecord({
              key: 'b1b2c3d4e5f60001',
              seq: 1,
              status: 'QUEUED',
              ageMin: 31,
              ownerSeat: 'seat1',
            });
            const hook = scene.runHook();
            expect(hook.status).toEqual(2);
            expect(hook.stderr).toContain('b1b2c3d4e5f60001');
            expect(hook.stderr).toContain('held 31m (by push stamp)');
            expect(hook.stderr).toContain('owner seat1');
            expect(hook.stderr).toContain('rhx radio.task.queue drain');
            expect(hook.stderr).toMatchSnapshot(); // the clean block, as the seat reads it
            const warm = scene.runHook();
            expect(warm.status).toEqual(2);
            expect(warm.stderr).toEqual(hook.stderr);
            expect(warm.cpu).toBeLessThan(40);
          },
        );
      });
    },
  );

  given(
    '[case8] a record queued 31 min, upstream:access, that awaits the commander with an ask on file',
    () => {
      when('[t0] the hook runs at Stop', () => {
        then(
          'it exits 0: the stop is free; its age, owner, and ask are printed',
          () => {
            const scene = genScene();
            scene.putRecord({
              key: 'b1b2c3d4e5f60002',
              seq: 1,
              status: 'QUEUED',
              reason: 'upstream:access',
              ageMin: 31,
              ownerSeat: 'seat1',
              awaitingHuman: 'commander',
              askRef: 'bulletin:grant-issues-write',
            });
            const hook = scene.runHook();
            expect(hook.stderr).toEqual('');
            expect(hook.status).toEqual(0);
            expect(hook.stdout).toContain('"systemMessage"');
            expect(hook.stdout).toContain('held 31m');
            expect(hook.stdout).toContain('owner seat1');
            expect(hook.stdout).toContain('waits on commander: uuid ');
            expect(hook.stdout).toContain('ask bulletin:grant-issues-write');
            // the whole line, as the seat reads it; the record key is fixed, so no mask
            expect(hook.stdout).toMatchSnapshot();
          },
        );
      });
      when(
        '[t1] the clock moves two minutes while the verdict is kept (RADIO_HELD_REMINDER_NOW)',
        () => {
          then(
            'the kept line goes stale: the shown age reads anew, never frozen',
            () => {
              const scene = genScene();
              scene.putRecord({
                key: 'b1b2c3d4e5f6000e',
                seq: 1,
                status: 'QUEUED',
                reason: 'upstream:access',
                ageMin: 31,
                ownerSeat: 'seat1',
                awaitingHuman: 'commander',
                askRef: 'bulletin:grant-issues-write',
              });
              expect(scene.runHook().stdout).toContain('held 31m');
              const later = String(Math.floor(Date.now() / 1000) + 2 * 60);
              const hook = scene.runHook({
                env: { RADIO_HELD_REMINDER_NOW: later },
              });
              expect(hook.status).toEqual(0);
              expect(hook.stdout).toContain('held 33m');
            },
          );
        },
      );
    },
  );

  given(
    '[case9] the same record, with the human named and no ask on file',
    () => {
      when('[t0] the hook runs at Stop', () => {
        then(
          'it exits 2 until the ask is recorded; the fix names how to record it',
          () => {
            const scene = genScene();
            scene.putRecord({
              key: 'b1b2c3d4e5f60003',
              seq: 1,
              status: 'QUEUED',
              reason: 'upstream:access',
              ageMin: 31,
              ownerSeat: 'seat1',
              awaitingHuman: 'commander',
            });
            const hook = scene.runHook();
            expect(hook.status).toEqual(2);
            expect(hook.stderr).toContain('held 31m');
            expect(hook.stderr).toContain(
              'rhx radio.task.queue set --uuid b1b2c3d4e5f60003 --awaiting-human <who> --ask <ref>',
            );
            expect(hook.stderr).toMatchSnapshot(); // the block with a fault reason, as the seat reads it
          },
        );
      });
    },
  );

  given('[case10] a record queued 5 min', () => {
    when('[t0] the hook runs at Stop', () => {
      then('it exits 0 and prints only: the stock bytes, no block', () => {
        const scene = genScene();
        scene.putRecord({
          key: 'b1b2c3d4e5f60004',
          seq: 1,
          status: 'QUEUED',
          ageMin: 5,
          ownerSeat: 'seat1',
        });
        const hook = scene.runHook();
        expect(hook.stderr).toEqual('');
        expect(hook.status).toEqual(0);
        expect(hook.stdout).toEqual(scene.runStock().stdout);
        expect(hook.stdout).toContain('"systemMessage"');
        expect(asHookSnap({ hook, proj: scene.proj })).toMatchSnapshot();
      });
    });
    when(
      '[t1] the clock passes the bound while the verdict is kept (RADIO_HELD_REMINDER_NOW)',
      () => {
        then(
          'the kept verdict goes stale at the bound: the stop is blocked',
          () => {
            const scene = genScene();
            scene.putRecord({
              key: 'b1b2c3d4e5f60005',
              seq: 1,
              status: 'QUEUED',
              ageMin: 5,
              ownerSeat: 'seat1',
            });
            expect(scene.runHook().status).toEqual(0);
            const later = String(Math.floor(Date.now() / 1000) + 26 * 60);
            const hook = scene.runHook({
              env: { RADIO_HELD_REMINDER_NOW: later },
            });
            expect(hook.status).toEqual(2);
            expect(hook.stderr).toContain('b1b2c3d4e5f60005');
          },
        );
      },
    );
  });

  given(
    '[case11] no queued record (one delivered with an old age file, one dropped long ago)',
    () => {
      when('[t0] the hook runs at Stop', () => {
        then('it exits 0, prints naught, and starts no node', () => {
          const scene = genScene();
          scene.putRecord({
            key: 'b1b2c3d4e5f60006',
            seq: 1,
            status: 'DELIVERED',
            ageMin: 90,
          });
          scene.putRecord({
            key: 'b1b2c3d4e5f60007',
            seq: 2,
            status: 'DROPPED',
            mtimeAgoMin: 90,
          });
          const hook = scene.runHook();
          expect(hook.status).toEqual(0);
          expect(hook.stdout).toEqual('');
          expect(hook.stderr).toEqual('');
          expect(hook.cpu).toBeLessThan(40);
          expect(asHookSnap({ hook, proj: scene.proj })).toMatchSnapshot();
        });
      });
    },
  );

  given(
    '[case12] a record a prior version wrote (no age file, no owner): its age is read from its file mtime',
    () => {
      when('[t0] its file was last written 31 min ago', () => {
        then(
          'it exits 2; the age names its source and the owner reads none recorded',
          () => {
            const scene = genScene();
            scene.putRecord({
              key: 'b1b2c3d4e5f60008',
              seq: 1,
              status: 'QUEUED',
              mtimeAgoMin: 31,
            });
            const hook = scene.runHook();
            expect(hook.status).toEqual(2);
            expect(hook.stderr).toContain('held 31m (by file mtime)');
            expect(hook.stderr).toContain('owner none recorded');
            expect(hook.stderr).toMatchSnapshot(); // the legacy block, as the seat reads it
          },
        );
      });
      when('[t1] its file was last written 5 min ago', () => {
        then('it exits 0, the stock bytes only', () => {
          const scene = genScene();
          scene.putRecord({
            key: 'b1b2c3d4e5f60009',
            seq: 1,
            status: 'QUEUED',
            mtimeAgoMin: 5,
          });
          const hook = scene.runHook();
          expect(hook.status).toEqual(0);
          expect(hook.stderr).toEqual('');
          expect(hook.stdout).toEqual(scene.runStock().stdout);
        });
      });
    },
  );

  given(
    '[case13] the price of a blocked stop: 10 cold runs on one record past its bound',
    () => {
      when('[t0] each runs', () => {
        then(
          'each blocks the stop; the cold read costs as the plain cold read',
          () => {
            const scene = genScene();
            scene.putRecord({
              key: 'b1b2c3d4e5f6000a',
              seq: 1,
              status: 'QUEUED',
              ageMin: 45,
              ownerSeat: 'seat1',
            });
            const cold = Array.from({ length: 10 }, () =>
              scene.runHook({ env: { RADIO_HELD_REMINDER_CACHE: '0' } }),
            );
            cold.forEach((run) => expect(run.status).toEqual(2));
            console.log(
              `PRICE.BLOCK load1 ${os.loadavg()[0]?.toFixed(1)} on ${os.cpus().length} cores · cold blocked (n10) ${asPriceText({ runs: cold })}`,
            );
          },
        );
      });
    },
  );

  given(
    '[case14] a seat whose .agent/.cache is not ignored: the hook keeps a verdict there',
    () => {
      const genSeat = () => {
        const scene = genScene();
        const hookDirRel = path.dirname(HOOK_REL_ROLE);
        fs.mkdirSync(path.join(scene.proj, path.dirname(hookDirRel)), {
          recursive: true,
        });
        fs.symlinkSync(__dirname, path.join(scene.proj, hookDirRel));
        fs.symlinkSync(
          path.join(REPO_ROOT, 'node_modules'),
          path.join(scene.proj, 'node_modules'),
        );
        scene.putRecord({ key: 'b1b2c3d4e5f6000c', seq: 1, status: 'QUEUED' });
        const ignore = path.join(
          scene.proj,
          '.agent/.cache/repo=bhuild/role=dispatcher/.gitignore',
        );
        return { scene, ignore };
      };
      when('[t0] the cold read runs', () => {
        then(
          'the cache root ignores itself, so git never sees the kept verdict',
          () => {
            const { scene, ignore } = genSeat();
            const hook = scene.runBash({ command: `bash ${HOOK_REL_ROLE}` });
            expect(hook.status).toEqual(0);
            expect(fs.readFileSync(ignore, 'utf-8')).toEqual('*\n');
          },
        );
      });
      when('[t1] the root already has an ignore', () => {
        then('it is kept as found', () => {
          const { scene, ignore } = genSeat();
          fs.mkdirSync(path.dirname(ignore), { recursive: true });
          fs.writeFileSync(ignore, '# a human edit\n*\n');
          scene.runBash({ command: `bash ${HOOK_REL_ROLE}` });
          expect(fs.readFileSync(ignore, 'utf-8')).toEqual(
            '# a human edit\n*\n',
          );
        });
      });
    },
  );

  given(
    '[case15] a queued record 50 min old whose age file is torn (a crash mid-write)',
    () => {
      when('[t0] the hook runs at Stop', () => {
        const hook = useBeforeAll(async () => {
          const scene = genScene();
          scene.putRecord({
            key: 'b1b2c3d4e5f6000b',
            seq: 1,
            status: 'QUEUED',
            ownerSeat: 'seat1',
            mtimeAgoMin: 50,
            ageMin: 45,
          });
          fs.writeFileSync(
            path.join(
              scene.proj,
              '.behavior/.radio/.held/b1b2c3d4e5f6000b.json',
            ),
            '{ "heldA',
          );
          return scene.runHook({ env: { RADIO_HELD_REMINDER_CACHE: '0' } });
        });
        then(
          'it still blocks, aged by the record file: one torn file never silences the reminder',
          () => {
            expect(hook.status).toEqual(2);
            expect(hook.stderr).toContain('b1b2c3d4e5f6000b');
            expect(hook.stderr).toContain('held 50m (by file mtime)');
          },
        );
        then('the block reads as the seat sees it', () => {
          expect(hook.stderr).toMatchSnapshot();
        });
      });
    },
  );

  given(
    '[case16] a record file that is not valid json, beside no other',
    () => {
      when('[t0] the hook runs at Stop', () => {
        then(
          'it reads as the stock read does: the same exit and stdout, the fault named on stderr',
          () => {
            const scene = genScene();
            const dir = path.join(scene.proj, '.behavior/.radio');
            fs.mkdirSync(dir, { recursive: true });
            fs.writeFileSync(
              path.join(dir, 'record.b1b2c3d4e5f6000d.json'),
              '{',
            );
            const hook = scene.runHook({
              env: { RADIO_HELD_REMINDER_CACHE: '0' },
            });
            const stock = scene.runStock();
            expect(hook.status).toEqual(stock.status);
            expect(hook.stdout).toEqual(stock.stdout);
            expect(hook.status).not.toEqual(2); // a fault never blocks the stop
            expect(hook.stderr).toContain('record.b1b2c3d4e5f6000d.json');
            // the fault, as the seat reads it; the stack frames (kept for the on-call engineer)
            // name this box's install path, so they are dropped from the snap, and node's
            // JSON.parse text varies by node version, so the why line is masked
            const lines = hook.stderr
              .split(scene.proj)
              .join('<proj>')
              .split('\n');
            expect(lines.some((line) => /^\s+at /.test(line))).toEqual(true);
            expect(
              lines
                .filter((line) => !/^\s+at /.test(line))
                .join('\n')
                .replace(/(├─ why:\s+).*/g, '$1<json parse fault>'),
            ).toMatchSnapshot();
          },
        );
      });
    },
  );

  given(
    '[case17] a record past the bound, and a cache dir the hook cannot write',
    () => {
      when('[t0] the hook runs at Stop', () => {
        const result = useBeforeAll(async () => {
          const scene = genScene();
          scene.putRecord({
            key: 'b1b2c3d4e5f6000e',
            seq: 1,
            status: 'QUEUED',
            ownerSeat: 'seat1',
            ageMin: 45,
          });
          // a file where the cache dir belongs: no uid, root included, can write beneath it
          const cdir = path.join(CACHE_ROOT, scene.proj.split('/').join('%'));
          fs.mkdirSync(path.dirname(cdir), { recursive: true });
          fs.writeFileSync(cdir, 'not a dir\n');
          try {
            const hook = scene.runHook();
            return {
              hook,
              cdir,
              cdirIsFile: fs.statSync(cdir).isFile(),
              proj: scene.proj,
            };
          } finally {
            fs.rmSync(cdir, { force: true });
          }
        });

        then(
          'it still blocks, with the record named: a cache fault never softens a block',
          () => {
            expect(result.hook.status).toEqual(2);
            expect(result.hook.stderr).toContain(
              '✋ ConstraintError: 1 held radio record',
            );
            expect(result.hook.stderr).toContain('b1b2c3d4e5f6000e');
          },
        );
        then(
          'it names the fault, where, why, and the fix, and that the next stop reads cold',
          () => {
            expect(result.hook.stderr).toContain(
              '\n\n💥 MalfunctionError: the stop reminder kept no verdict; the next stop reads cold\n',
            );
            expect(result.hook.stderr).toContain(`├─ where: ${result.cdir}/`);
            expect(result.hook.stderr).toContain('├─ why:   ENOTDIR');
            expect(result.hook.stderr).toContain(
              `└─ fix:   make ${result.cdir} a dir this user can write`,
            );
          },
        );
        then('it keeps no verdict: the cache path is left as it was', () => {
          expect(result.cdirIsFile).toEqual(true);
        });
        then('the block and the fault read as the seat sees them', () => {
          // the cache path carries the repo root and the proj, and the temp file a pid: each is masked
          expect(
            result.hook.stderr
              .split(path.normalize(result.cdir))
              .join('<cache dir>')
              .split(result.proj)
              .join('<proj>')
              .replace(/(\.tmp\.)\d+/g, '$1<pid>'),
          ).toMatchSnapshot();
        });
      });
    },
  );

  given(
    '[case18] a record past the bound behind a shut gate (no radio.uses set, so the gate is shut)',
    () => {
      when('[t0] the hook runs at Stop', () => {
        const hook = useBeforeAll(async () => {
          const scene = genScene();
          scene.putRecord({
            key: 'b1b2c3d4e5f60012',
            seq: 1,
            status: 'QUEUED',
            ownerSeat: 'seat1',
            ageMin: 31,
          });
          return scene.runHook();
        });
        then('it blocks the stop', () => {
          expect(hook.status).toEqual(2);
        });
        then(
          "the first act it names is the human's lift, before the drain that cannot deliver it",
          () => {
            expect(hook.stderr).toContain(
              "its gate is shut; lift it (a human's act): rhx radio.uses",
            );
            expect(hook.stderr.indexOf('lift it')).toBeLessThan(
              hook.stderr.indexOf('then deliver it'),
            );
          },
        );
        then('the block renders as the seat reads it', () => {
          expect(hook.stderr).toMatchSnapshot();
        });
      });
    },
  );

  given(
    '[case19] a queued record whose own text names a settled status',
    () => {
      when('[t0] the hook runs at Stop', () => {
        const result = useBeforeAll(async () => {
          const scene = genScene();
          scene.putRecord({
            key: 'b1b2c3d4e5f60013',
            seq: 1,
            status: 'QUEUED',
            ownerSeat: 'seat1',
            ageMin: 31,
          });
          // a body that quotes the settled field: json escapes its quotes, so it cannot read as the field
          const file = path.join(
            scene.proj,
            '.behavior/.radio/record.b1b2c3d4e5f60013.json',
          );
          const record = JSON.parse(fs.readFileSync(file, 'utf8'));
          fs.writeFileSync(
            file,
            JSON.stringify(
              {
                ...record,
                description:
                  'when it lands it reads "recordStatus": "DELIVERED"',
              },
              null,
              2,
            ) + '\n',
          );
          return { hook: scene.runHook(), text: fs.readFileSync(file, 'utf8') };
        });
        then('the file text carries the literal, escaped', () => {
          expect(result.text).toContain('\\"recordStatus\\": \\"DELIVERED\\"');
        });
        then('the record still reads as queued, and blocks the stop', () => {
          expect(result.hook.status).toEqual(2);
          expect(result.hook.stderr).toContain('b1b2c3d4e5f60013');
        });
      });
    },
  );

  given(
    '[case20] the incident journey: a record past the bound, the ask recorded by the real set verb, then settled',
    () => {
      const scene = useBeforeAll(async () => {
        const made = genScene();
        made.putRecord({
          key: 'b1b2c3d4e5f60014',
          seq: 1,
          status: 'QUEUED',
          reason: 'upstream:access',
          ownerSeat: 'seat1',
          ageMin: 31,
        });
        return made;
      });
      const runSet = (input: { args: string }) =>
        scene.runBash({
          command: `node -e ${JSON.stringify(`import(${JSON.stringify(path.join(PKG, 'dist/contract/cli/index.js'))}).then(m => m.cli.radioTaskQueue())`)} -- set --uuid b1b2c3d4e5f60014 ${input.args}`,
        });

      when('[t0] the seat stops', () => {
        const hook = useBeforeAll(async () => scene.runHook());
        then('it blocks, and names the act that records the ask', () => {
          expect(hook.status).toEqual(2);
          expect(hook.stderr).toContain(
            'rhx radio.task.queue set --uuid b1b2c3d4e5f60014 --awaiting-human <who> --ask <ref>',
          );
        });
      });

      when('[t1] the seat records the ask via the set verb, then stops', () => {
        const result = useBeforeAll(async () => ({
          set: runSet({
            args: '--awaiting-human commander --ask bulletin:grant-issues-write',
          }),
          hook: scene.runHook(),
        }));
        then('the set lands, and says the stop now lets it pass', () => {
          expect(result.set.status).toEqual(0);
          expect(result.set.stdout).toContain(
            'it waits on commander (ask bulletin:grant-issues-write), so the stop lets it pass',
          );
        });
        then(
          'the stop is free, and the line names the human and the ask',
          () => {
            expect(result.hook.status).toEqual(0);
            expect(result.hook.stdout).toContain('waits on commander: uuid ');
            expect(result.hook.stdout).toContain(
              'ask bulletin:grant-issues-write',
            );
            expect(result.hook.stdout).toMatchSnapshot();
          },
        );
      });

      when('[t2] the record settles, then the seat stops', () => {
        const hook = useBeforeAll(async () => {
          scene.putRecord({
            key: 'b1b2c3d4e5f60014',
            seq: 1,
            status: 'DELIVERED',
            ownerSeat: 'seat1',
          });
          return scene.runHook();
        });
        then('it says naught and exits 0', () => {
          expect(hook.status).toEqual(0);
          expect(hook.stdout).toEqual('');
          expect(hook.stderr).toEqual('');
        });
      });
    },
  );

  given(
    '[case21] a queued record past the bound, in a route dir whose name starts with a dot',
    () => {
      when('[t0] the hook and the stock read run at Stop', () => {
        const result = useBeforeAll(async () => {
          const scene = genScene();
          scene.putRecord({
            key: 'b1b2c3d4e5f60015',
            seq: 1,
            status: 'QUEUED',
            ownerSeat: 'seat1',
            route: '.v2026_11_28.dotroute',
            ageMin: 31,
          });
          return { hook: scene.runHook(), stock: scene.runStock() };
        });
        then(
          'the hook sees the record the dao sees: the stock line names it, and the stop blocks',
          () => {
            expect(result.stock.stdout).toContain('1 task');
            expect(result.hook.stdout).toEqual(result.stock.stdout);
            expect(result.hook.status).toEqual(2);
            expect(result.hook.stderr).toContain('b1b2c3d4e5f60015');
          },
        );
        then('the block reads as the seat sees it', () => {
          expect(result.hook.stderr).toMatchSnapshot();
        });
      });
    },
  );
});
