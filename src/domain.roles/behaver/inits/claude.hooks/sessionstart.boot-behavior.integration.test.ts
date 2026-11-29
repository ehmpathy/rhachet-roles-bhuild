import { spawnSync } from 'child_process';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { genTempDir, given, then, useBeforeAll, when } from 'test-fns';

import { ROLE_BEHAVER } from '../../getBehaverRole';

/**
 * .what = proves the boot-behavior hook's bash guard keeps the node read's verdict, and prices it
 * .why  = the guard may stay silent only where the node read is silent (no bind flag in the repo),
 *         and must hand every other case to the node read. so exit code, stdout, and stderr must
 *         equal the node read's in each case; and an unbound start must start no node and no git
 *
 * .note = starts are counted via a shim dir first on PATH: `node` and `git` there log one line,
 *         then exec the real binary. portable to any runner, no strace needed
 */

const REPO_ROOT = path.join(__dirname, '../../../../..');
const HOOK = path.join(__dirname, 'sessionstart.boot-behavior.sh');

// the real binaries the shims exec
const NODE_REAL = process.execPath;
const GIT_REAL = spawnSync('bash', ['-c', 'command -v git'], {
  encoding: 'utf-8',
}).stdout.trim();

// a git repo on `branch`, one commit, this repo's node_modules linked in (so `node -e import(...)` can load the cli)
const genFixture = (input: {
  branch: string | null;
  flags: Array<{ behavior: string; flag: string }>;
}): string => {
  const dir = genTempDir({
    slug: 'bootbeh-guard',
    git: input.branch !== null,
  });
  fs.symlinkSync(
    path.join(REPO_ROOT, 'node_modules'),
    path.join(dir, 'node_modules'),
  );
  if (input.branch) {
    spawnSync('git', ['checkout', '-q', '-B', input.branch], { cwd: dir });
  }
  for (const one of input.flags) {
    const behaviorDir = path.join(dir, '.behavior', one.behavior);
    fs.mkdirSync(path.join(behaviorDir, '.bind'), { recursive: true });
    fs.writeFileSync(path.join(behaviorDir, '.bind', one.flag), '');
    fs.writeFileSync(
      path.join(behaviorDir, '0.wish.md'),
      `wish = ${one.behavior}\n`,
    );
  }
  return dir;
};

// a PATH dir whose node and git log a start, then exec the real binary
const genShimDir = (input: {
  dir: string;
}): { shimDir: string; log: string } => {
  const shimDir = path.join(input.dir, '.shims');
  const log = path.join(input.dir, '.shims.log');
  fs.mkdirSync(shimDir, { recursive: true });
  for (const [name, real] of [
    ['node', NODE_REAL],
    ['git', GIT_REAL],
  ] as const) {
    const file = path.join(shimDir, name);
    fs.writeFileSync(
      file,
      `#!/usr/bin/env bash\necho ${name} >> "${log}"\nexec "${real}" "$@"\n`,
    );
    fs.chmodSync(file, 0o755);
  }
  return { shimDir, log };
};

const asEnv = (input: { shimDir: string | null }) => {
  const { BASH_ENV: _a, ENV: _b, ...env } = process.env;
  return {
    ...env,
    PATH: input.shimDir ? `${input.shimDir}:${env.PATH}` : env.PATH,
  };
};

// the onBoot payload fields the hook could read; no reader takes the event name, so none is sent
const asPayload = () =>
  JSON.stringify({
    session_id: 's1',
    source: 'startup',
  });

// run the hook (or the prior node read) in dir
const run = (input: {
  dir: string;
  via: 'hook' | 'node-read';
  shimDir?: string | null;
}) => {
  const started = process.hrtime.bigint();
  const result =
    input.via === 'hook'
      ? spawnSync('bash', [HOOK], {
          cwd: input.dir,
          input: asPayload(),
          encoding: 'utf-8',
          env: asEnv({ shimDir: input.shimDir ?? null }),
        })
      : spawnSync(
          NODE_REAL,
          [
            '-e',
            "import('rhachet-roles-bhuild/cli').then(m => m.cli.bootBehavior())",
          ],
          {
            cwd: input.dir,
            input: asPayload(),
            encoding: 'utf-8',
            env: asEnv({ shimDir: null }),
          },
        );
  return {
    exitCode: result.status ?? -1,
    stdout: result.stdout ?? '',
    stderr: result.stderr ?? '',
    wallMs: Number(process.hrtime.bigint() - started) / 1e6,
  };
};

// the bytes a seat reads, with each temp dir masked so the snapshot is stable across runs
const asSnap = (input: {
  result: { exitCode: number; stdout: string; stderr: string };
}): { exitCode: number; stdout: string; stderr: string } => {
  const asMasked = (text: string): string =>
    text.replace(/\/[^\s'"]*bootbeh-guard[^\s'"/]*/g, '<tempdir>');
  return {
    exitCode: input.result.exitCode,
    stdout: asMasked(input.result.stdout),
    stderr: asMasked(input.result.stderr),
  };
};

const asStarts = (input: { log: string }): string[] =>
  fs.existsSync(input.log)
    ? fs.readFileSync(input.log, 'utf-8').split('\n').filter(Boolean)
    : [];

describe('sessionstart.boot-behavior.sh', () => {
  given('[case1] an unbound repo (no .behavior dir)', () => {
    const scene = useBeforeAll(async () => {
      const dir = genFixture({ branch: 'feat/x', flags: [] });
      const { shimDir, log } = genShimDir({ dir });
      return {
        hook: run({ dir, via: 'hook', shimDir }),
        nodeRead: run({ dir, via: 'node-read' }),
        starts: asStarts({ log }),
      };
    });

    when('[t0] the hook runs', () => {
      then('it exits 0, silent, as the node read does', () => {
        expect(scene.nodeRead).toMatchObject({
          exitCode: 0,
          stdout: '',
          stderr: '',
        });
        expect(scene.hook).toMatchObject({
          exitCode: 0,
          stdout: scene.nodeRead.stdout,
          stderr: scene.nodeRead.stderr,
        });
      });
      then('it starts no node and no git', () => {
        expect(scene.starts).toEqual([]);
      });
      then('the silent output matches the snapshot', () => {
        expect(asSnap({ result: scene.hook })).toMatchSnapshot();
      });
    });
  });

  given('[case2] .behavior has only a flag of another branch', () => {
    const scene = useBeforeAll(async () => {
      const dir = genFixture({
        branch: 'feat/x',
        flags: [{ behavior: 'v1.other', flag: 'feat.other.flag' }],
      });
      const { shimDir, log } = genShimDir({ dir });
      return {
        hook: run({ dir, via: 'hook', shimDir }),
        nodeRead: run({ dir, via: 'node-read' }),
        starts: asStarts({ log }),
      };
    });

    when('[t0] the hook runs', () => {
      then('it hands over to the node read, and both stay silent', () => {
        expect(scene.starts).toContain('node');
        expect(scene.nodeRead).toMatchObject({ exitCode: 0, stdout: '' });
        expect(scene.hook).toMatchObject({
          exitCode: 0,
          stdout: scene.nodeRead.stdout,
          stderr: scene.nodeRead.stderr,
        });
      });
      then('the output matches the snapshot', () => {
        expect(asSnap({ result: scene.hook })).toMatchSnapshot();
      });
    });
  });

  given('[case3] a bound branch', () => {
    const scene = useBeforeAll(async () => {
      const dir = genFixture({
        branch: 'main',
        flags: [{ behavior: 'v1.mine', flag: 'main.flag' }],
      });
      return {
        hook: run({ dir, via: 'hook' }),
        nodeRead: run({ dir, via: 'node-read' }),
      };
    });

    when('[t0] the hook runs', () => {
      then('it prints the node read context, byte for byte', () => {
        expect(scene.nodeRead.exitCode).toEqual(0);
        expect(scene.nodeRead.stdout).toMatch(/BOUND BEHAVIOR: v1\.mine/);
        expect(scene.hook).toMatchObject({
          exitCode: 0,
          stdout: scene.nodeRead.stdout,
          stderr: scene.nodeRead.stderr,
        });
      });
      then('the context matches the snapshot', () => {
        expect(asSnap({ result: scene.hook })).toMatchSnapshot();
      });
    });
  });

  given('[case7] a bound branch whose route dir name starts with a dot', () => {
    const scene = useBeforeAll(async () => {
      const dir = genFixture({
        branch: 'main',
        flags: [{ behavior: '.v1.dotroute', flag: 'main.flag' }],
      });
      return {
        hook: run({ dir, via: 'hook' }),
        nodeRead: run({ dir, via: 'node-read' }),
      };
    });

    when('[t0] the hook runs', () => {
      then(
        'it sees the bind the node read sees, and prints its context',
        () => {
          expect(scene.nodeRead.stdout).toMatch(
            /BOUND BEHAVIOR: \.v1\.dotroute/,
          );
          expect(scene.hook).toMatchObject({
            exitCode: 0,
            stdout: scene.nodeRead.stdout,
            stderr: scene.nodeRead.stderr,
          });
        },
      );
      then('the context matches the snapshot', () => {
        expect(asSnap({ result: scene.hook })).toMatchSnapshot();
      });
    });
  });

  given('[case4] two binds clash on this branch', () => {
    const scene = useBeforeAll(async () => {
      const dir = genFixture({
        branch: 'main',
        flags: [
          { behavior: 'v1.a', flag: 'main.flag' },
          { behavior: 'v1.b', flag: 'main.flag' },
        ],
      });
      return {
        hook: run({ dir, via: 'hook' }),
        nodeRead: run({ dir, via: 'node-read' }),
      };
    });

    when('[t0] the hook runs', () => {
      then('it warns on stderr as the node read does, and exits 0', () => {
        expect(scene.nodeRead.stderr).not.toEqual('');
        expect(scene.hook).toMatchObject({
          exitCode: 0,
          stdout: scene.nodeRead.stdout,
          stderr: scene.nodeRead.stderr,
        });
      });
      then('the clash warn matches the snapshot', () => {
        expect(asSnap({ result: scene.hook })).toMatchSnapshot();
      });
    });
  });

  given('[case5] a dir that is no git repo, with no .behavior', () => {
    const scene = useBeforeAll(async () => {
      const dir = genFixture({ branch: null, flags: [] });
      return { hook: run({ dir, via: 'hook' }) };
    });

    when('[t0] the hook runs', () => {
      then('it exits 0, silent', () => {
        expect(scene.hook).toMatchObject({
          exitCode: 0,
          stdout: '',
          stderr: '',
        });
      });
      then('the silent output matches the snapshot', () => {
        expect(asSnap({ result: scene.hook })).toMatchSnapshot();
      });
    });
  });

  given('[case6] the price of an unbound start', () => {
    const scene = useBeforeAll(async () => {
      const dir = genFixture({ branch: 'feat/x', flags: [] });
      const getMedian = (input: { values: number[] }): number =>
        [...input.values].sort((a, b) => a - b)[
          Math.floor(input.values.length / 2)
        ]!;
      run({ dir, via: 'hook' }); // warm
      const hookWalls = Array.from(
        { length: 15 },
        () => run({ dir, via: 'hook' }).wallMs,
      );
      const nodeWalls = Array.from(
        { length: 5 },
        () => run({ dir, via: 'node-read' }).wallMs,
      );
      return {
        hookMedianMs: getMedian({ values: hookWalls }),
        nodeMedianMs: getMedian({ values: nodeWalls }),
      };
    });

    when('[t0] the hook and the node read each run unbound', () => {
      then('the hook median wall is under half the node read median', () => {
        process.stderr.write(`PRICE ${JSON.stringify(scene)}\n`);
        expect(scene.hookMedianMs).toBeLessThan(scene.nodeMedianMs / 2);
      });
    });
  });

  given(
    '[case8] the price of an unbound start via the onBoot command the role binds',
    () => {
      const scene = useBeforeAll(async () => {
        const dir = genFixture({ branch: 'feat/x', flags: [] });
        // the rhachet run --init form finds the hook under .agent, as in a seat
        fs.symlinkSync(
          path.join(REPO_ROOT, '.agent'),
          path.join(dir, '.agent'),
        );
        const [onBoot] = ROLE_BEHAVER.hooks?.onBrain?.onBoot ?? [];
        if (!onBoot) throw new Error('behaver declares no onBoot command');
        const runBound = (input: { shimDir: string | null }) => {
          const started = process.hrtime.bigint();
          const result = spawnSync(
            'bash',
            ['-c', `${onBoot.command}\nrc=$?\ntimes 1>&2\nexit $rc`],
            {
              cwd: dir,
              input: asPayload(),
              encoding: 'utf-8',
              env: asEnv({ shimDir: input.shimDir }),
            },
          );
          const wallMs = Number(process.hrtime.bigint() - started) / 1e6;
          const lines = (result.stderr ?? '').trim().split('\n');
          const match = (lines[lines.length - 1] ?? '').match(
            /(\d+)m([\d.]+)s (\d+)m([\d.]+)s/,
          );
          if (!match)
            throw new Error(`child cpu unread: ${result.stderr ?? ''}`);
          const cpuMs =
            (Number(match[1]) * 60 +
              Number(match[2]) +
              Number(match[3]) * 60 +
              Number(match[4])) *
            1000;
          return {
            exitCode: result.status ?? -1,
            stdout: result.stdout ?? '',
            cpuMs,
            wallMs,
          };
        };
        runBound({ shimDir: null }); // warm
        const { shimDir, log } = genShimDir({ dir });
        runBound({ shimDir }); // one shimmed run, to count its node and git starts
        return {
          command: onBoot.command,
          starts: asStarts({ log }),
          runs: Array.from({ length: 10 }, () => runBound({ shimDir: null })),
        };
      });

      when('[t0] the bound command runs unbound, 10 times', () => {
        then('each exits 0 with no route context', () => {
          scene.runs.forEach((one) => {
            expect(one.exitCode).toEqual(0);
            expect(one.stdout).not.toContain('BOUND BEHAVIOR');
          });
        });
        then('its p95 stays inside the mech.yml bounds', () => {
          const asP95 = (values: number[]): number =>
            [...values].sort((a, b) => a - b)[
              Math.ceil(0.95 * values.length) - 1
            ]!;
          const cpuP95 = asP95(scene.runs.map((one) => one.cpuMs));
          const wallP95 = asP95(scene.runs.map((one) => one.wallMs));
          process.stderr.write(
            `PRICE.BOUND ${JSON.stringify({ command: scene.command, starts: scene.starts, cpuP95, wallP95, load1: os.loadavg()[0] })}\n`,
          );
          const mech = fs.readFileSync(
            path.join(__dirname, '../../mech.yml'),
            'utf-8',
          );
          const asBound = (key: string): number =>
            Number(new RegExp(`^\\s*${key}:\\s*(\\d+)`, 'm').exec(mech)?.[1]);
          expect(cpuP95).toBeLessThan(asBound('cpu'));
          expect(wallP95).toBeLessThan(asBound('wall'));
        });
      });
    },
  );
});
