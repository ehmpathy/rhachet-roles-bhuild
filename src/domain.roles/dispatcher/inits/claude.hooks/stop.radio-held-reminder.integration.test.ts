import { spawnSync } from 'child_process';
import fs from 'fs';
import { ConstraintError, MalfunctionError } from 'helpful-errors';
import os from 'os';
import path from 'path';
import { given, then, useBeforeAll, when } from 'test-fns';

/**
 * .what = clamps the dispatcher's onStop hook, stop.radio-held-reminder.sh: its stdout and exit are the
 *         stock `radio.task.queue get --when hook.onStop`, byte for byte, for each record status; it
 *         starts no node with no queued record; a kept verdict serves a repeat stop by builtins; a
 *         changed record is read again; it never exits 2, so it never blocks the stop
 * .why  = the stock command loads the whole radioTaskQueue cli, so a loaded box timed the stop out at
 *         its 10 s cut; this suite proves the cure keeps the stock behavior and prices it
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
// the stock command, exactly as main binds it at onStop
const STOCK_BOUND = `node -e "import('rhachet-roles-bhuild/cli').then(m => m.cli.radioTaskQueue())" -- get --when hook.onStop`;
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

const asRecordJson = (input: {
  key: string;
  seq: number;
  status: 'QUEUED' | 'DELIVERED' | 'DROPPED';
  reason?: string | null;
  description?: string;
}): string =>
  JSON.stringify(
    {
      key: input.key,
      kind: 'create',
      repo: { owner: 'sandpine', name: 'svc-lessons' },
      exid: null,
      title: `fixture task ${input.key}`,
      description: input.description ?? 'a fixture queued record',
      status: null,
      via: 'gh.issues',
      auth: null,
      idem: null,
      heldSeq: input.seq,
      recordStatus: input.status,
      reason: input.reason ?? null,
      deliveredExid: input.status === 'DELIVERED' ? '1' : null,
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
    input: Parameters<typeof asRecordJson>[0] & { route?: string },
  ) => {
    const dir = input.route
      ? path.join(proj, '.behavior', input.route, '.radio')
      : path.join(proj, '.behavior', '.radio');
    fs.mkdirSync(dir, { recursive: true });
    const file = path.join(dir, `record.${input.key}.json`);
    fs.writeFileSync(file, asRecordJson(input));
    return file;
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
  // the project links the hook dir (and, where asked, node_modules), so the role path resolves as in a seat
  const linkSeat = (input: { modules: boolean }) => {
    const hookDirRel = path.dirname(HOOK_REL_ROLE);
    fs.mkdirSync(path.join(proj, path.dirname(hookDirRel)), {
      recursive: true,
    });
    fs.symlinkSync(__dirname, path.join(proj, hookDirRel));
    if (input.modules)
      fs.symlinkSync(
        path.join(REPO_ROOT, 'node_modules'),
        path.join(proj, 'node_modules'),
      );
  };
  return { proj, putRecord, runBash, runHook, runStock, linkSeat };
};

const getPercentile = (input: { values: number[]; q: number }): number => {
  const sorted = [...input.values].sort((a, b) => a - b);
  return sorted[Math.max(0, Math.ceil(input.q * sorted.length) - 1)]!;
};

/**
 * .what = the cpu and wall p50/p95 of a set of runs, as the PRICE line prints them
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
    when('[t0] the hook runs at onStop', () => {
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
      when('[t0] the hook runs at onStop', () => {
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
          'its stdout and exit are the stock, both times; the repeat starts no node',
          () => {
            const stock = scene.runStock();
            expect(stock.stdout).toContain('"systemMessage"');
            const cold = scene.runHook();
            expect(cold.stderr).toEqual(stock.stderr);
            expect(cold.status).toEqual(stock.status);
            expect(cold.status).toEqual(0);
            expect(cold.stdout).toEqual(stock.stdout);
            expect(
              asHookSnap({ hook: cold, proj: scene.proj }),
            ).toMatchSnapshot(); // the stock line, as the seat reads it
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
            scene.linkSeat({ modules: true });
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

  given('[case5] a seat whose package has no cold read module', () => {
    when('[t0] the hook runs with a queued record', () => {
      then(
        'it runs the stock command itself: the same exit and stdout as the stock bound there, never 2',
        () => {
          const scene = genScene();
          scene.linkSeat({ modules: false });
          scene.putRecord({
            key: 'a1b2c3d4e5f60008',
            seq: 8,
            status: 'QUEUED',
          });
          const hook = scene.runBash({ command: `bash ${HOOK_REL_ROLE}` });
          const stock = scene.runBash({ command: STOCK_BOUND });
          expect(hook.status).toEqual(stock.status);
          expect(hook.stdout).toEqual(stock.stdout);
          expect(hook.status).not.toEqual(2);
        },
      );
    });
    when('[t1] the hook runs with no queued record', () => {
      then('it exits 0, silent: no record, no package read', () => {
        const scene = genScene();
        scene.linkSeat({ modules: false });
        const hook = scene.runBash({ command: `bash ${HOOK_REL_ROLE}` });
        expect(hook.status).toEqual(0);
        expect(hook.stdout).toEqual('');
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

  given('[case7] a record file that is not valid json, beside no other', () => {
    when('[t0] the hook runs at onStop, twice', () => {
      const result = useBeforeAll(async () => {
        const scene = genScene();
        const dir = path.join(scene.proj, '.behavior/.radio');
        fs.mkdirSync(dir, { recursive: true });
        fs.writeFileSync(path.join(dir, 'record.b1b2c3d4e5f6000d.json'), '{');
        return {
          first: scene.runHook(),
          second: scene.runHook(),
          stock: scene.runStock(),
        };
      });
      then(
        'it reads as the stock read does: the same exit and stdout, never 2',
        () => {
          expect(result.first.status).toEqual(result.stock.status);
          expect(result.first.stdout).toEqual(result.stock.stdout);
          expect(result.first.status).not.toEqual(2);
          expect(result.first.stderr).toContain('record.b1b2c3d4e5f6000d.json');
        },
      );
      then(
        'a fault keeps no verdict: the repeat reads cold, and faults the same way',
        () => {
          expect(result.second.status).toEqual(result.first.status);
          expect(result.second.stderr).toContain(
            'record.b1b2c3d4e5f6000d.json',
          );
        },
      );
    });
  });

  given(
    '[case8] a queued record, and a cache dir the hook cannot write',
    () => {
      when('[t0] the hook runs at onStop', () => {
        then(
          'it prints the stock bytes and exits 0: a cache fault never stops the read',
          () => {
            const scene = genScene();
            scene.putRecord({
              key: 'b1b2c3d4e5f6000e',
              seq: 1,
              status: 'QUEUED',
            });
            // a file where the cache dir belongs: no uid, root included, can write beneath it
            const cdir = path.join(CACHE_ROOT, scene.proj.split('/').join('%'));
            fs.mkdirSync(path.dirname(cdir), { recursive: true });
            fs.writeFileSync(cdir, 'not a dir\n');
            try {
              const hook = scene.runHook();
              const stock = scene.runStock();
              expect(hook.status).toEqual(0);
              expect(hook.stdout).toEqual(stock.stdout);
              expect(hook.stderr).toEqual(stock.stderr);
              expect(fs.statSync(cdir).isFile()).toEqual(true);
            } finally {
              fs.rmSync(cdir, { force: true });
            }
          },
        );
      });
    },
  );

  given('[case9] a queued record whose own text names a settled status', () => {
    when('[t0] the hook runs at onStop', () => {
      then(
        'json escapes the quotes, so the record still reads as queued: the stock bytes',
        () => {
          const scene = genScene();
          const file = scene.putRecord({
            key: 'b1b2c3d4e5f60013',
            seq: 1,
            status: 'QUEUED',
            description: 'when it lands it reads "recordStatus": "DELIVERED"',
          });
          expect(fs.readFileSync(file, 'utf8')).toContain(
            '\\"recordStatus\\": \\"DELIVERED\\"',
          );
          const hook = scene.runHook();
          const stock = scene.runStock();
          expect(stock.stdout).toContain('"systemMessage"');
          expect(hook.status).toEqual(0);
          expect(hook.stdout).toEqual(stock.stdout);
        },
      );
    });
  });

  given(
    '[case10] a queued record in a route dir whose name starts with a dot',
    () => {
      when('[t0] the hook and the stock read run at onStop', () => {
        then('the hook sees the record the dao sees: the stock bytes', () => {
          const scene = genScene();
          scene.putRecord({
            key: 'b1b2c3d4e5f60015',
            seq: 1,
            status: 'QUEUED',
            route: '.v2026_11_28.dotroute',
          });
          const hook = scene.runHook();
          const stock = scene.runStock();
          expect(stock.stdout).toContain('1 task');
          expect(hook.status).toEqual(0);
          expect(hook.stdout).toEqual(stock.stdout);
        });
      });
    },
  );

  given(
    '[case11] a seat whose .agent/.cache is not ignored: the hook keeps a verdict there',
    () => {
      const genSeat = () => {
        const scene = genScene();
        scene.linkSeat({ modules: true });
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
});
