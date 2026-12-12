import { spawnSync } from 'child_process';
import fs from 'fs';
import path from 'path';
import { given, then, useBeforeAll, useThen, when } from 'test-fns';

import { genConsumerRepo, runRhachetSkill } from '../.test/infra';

/**
 * .what = acceptance tests for the release gate `radio-queue-drained`, run as the seam runs it
 * .why  = the gate is a shell file the `git.release` seam spawns; its `exec node -e import(...)`
 *         line, its argv, and its exit code are the contract, and only a spawn of the built file
 *         proves them
 *
 * .note = the gate is spawned from `dist/`, the build `test:acceptance` makes first. rhachet 1.55.2
 *         never links a role's `gates/` dir into `.agent/`, so the test names the built path
 *         itself; the day the link lands, this path is the one place to repoint
 * .note = pushes go via os.fileops, so no credentials are needed; an unset radio.uses meter reads
 *         as blocked, so a push stays QUEUED
 */

const PATH_GATE = path.join(
  process.cwd(),
  'dist',
  'domain.roles',
  'dispatcher',
  'gates',
  'git.release',
  'radio-queue-drained.sh',
);

// the gate, spawned at a dir, with an isolated home
const runGate = (input: {
  repoDir: string;
  homeDir: string;
  args: string[];
}): { stdout: string; stderr: string; exitCode: number } => {
  const result = spawnSync(PATH_GATE, input.args, {
    cwd: input.repoDir,
    env: { ...process.env, HOME: input.homeDir },
    encoding: 'utf-8',
    // the seam's own bound for a gate: a slower gate is killed by the seam, so it fails here too
    timeout: 10000,
  });
  return {
    stdout: result.stdout,
    stderr: result.stderr,
    exitCode: result.status ?? -1,
  };
};

// the call the seam makes
const ARGS_SEAM = [
  '--into',
  'main',
  '--from',
  'feat/book-a-lesson',
  '--mode',
  'apply',
];

// a consumer repo at a feature branch, with an isolated home
const genScene = (input: { slug: string }) => {
  const consumer = genConsumerRepo({
    prefix: `gate-radio-acpt-${input.slug}-`,
    branchName: 'feat/book-a-lesson',
  });
  const homeDir = path.join(consumer.repoDir, '.home');
  fs.mkdirSync(homeDir);
  return { repoDir: consumer.repoDir, homeDir };
};

// push one task into the scene, via os.fileops: no credentials, and a shut radio keeps it QUEUED
const pushTask = (input: {
  scene: { repoDir: string; homeDir: string };
  title: string;
  into?: string;
}): void => {
  const push = runRhachetSkill({
    repo: 'bhuild',
    role: 'dispatcher',
    skill: 'radio.task.push',
    args: `--via os.fileops --into ${input.into ?? 'sandpine/svc-rentals'} --title "${input.title}" --description "details for ${input.title}"`,
    repoDir: input.scene.repoDir,
    env: { HOME: input.scene.homeDir },
    timeout: 30000,
  });
  expect(push.exitCode).toEqual(2);
};

// every record file the pushes wrote, anywhere under the scene
const findRecordPaths = (input: { dir: string }): string[] =>
  fs
    .readdirSync(input.dir, { withFileTypes: true })
    .filter((entry) => entry.name !== '.home' && entry.name !== '.git')
    .flatMap((entry) => {
      const full = path.join(input.dir, entry.name);
      if (entry.isDirectory()) return findRecordPaths({ dir: full });
      return /^record\..*\.json$/.test(entry.name) ? [full] : [];
    });

// mask the bytes that differ per run, so a snapshot pins the render alone:
// the scene's paths (as given and as the fs resolves them), the record keys, and the stack frames
const asMasked = (input: { output: string; repoDir: string }): string =>
  input.output
    .split(fs.realpathSync(input.repoDir))
    .join('<repo>')
    .split(input.repoDir)
    .join('<repo>')
    .replace(/\b[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}\b/g, '<uuid>')
    .replace(/\b[0-9a-f]{16}\b/g, '<key>')
    .split('\n')
    .filter((line) => !/^\s+at /.test(line) && !/^\s+\.\.\. .* more/.test(line))
    .join('\n')
    .trim();

describe('gate.git.release.radio-queue-drained.acceptance', () => {
  given('[case1] the built gate file', () => {
    when('[t0] the build has run', () => {
      then('it is present and executable', () => {
        expect(fs.existsSync(PATH_GATE)).toEqual(true);
        expect(fs.statSync(PATH_GATE).mode & 0o111).not.toEqual(0);
      });
    });
  });

  given('[case2] a consumer repo with no radio task', () => {
    const scene = useBeforeAll(async () => genScene({ slug: 'drained' }));

    when('[t0] the seam calls the gate', () => {
      const result = useThen('the gate runs', () =>
        runGate({ ...scene, args: ARGS_SEAM }),
      );

      then('exit 0, and it says naught is undelivered', () => {
        expect(result.exitCode).toEqual(0);
        expect(result.stdout.trim()).toEqual(
          '🦫 radio queue drained: naught undelivered',
        );
        expect(
          asMasked({ output: result.stdout, repoDir: scene.repoDir }),
        ).toMatchSnapshot();
      });
    });
  });

  given('[case3] a consumer repo with one task queued behind a shut radio', () => {
    const scene = useBeforeAll(async () => {
      const one = genScene({ slug: 'queued' });
      const push = runRhachetSkill({
        repo: 'bhuild',
        role: 'dispatcher',
        skill: 'radio.task.push',
        args: `--via os.fileops --into sandpine/svc-rentals --title "wetsuit sizes" --description "count the 4/3s"`,
        repoDir: one.repoDir,
        env: { HOME: one.homeDir },
        timeout: 30000,
      });
      return { ...one, pushExitCode: push.exitCode };
    });

    when('[t0] the seam calls the gate', () => {
      const result = useThen('the gate runs', () =>
        runGate({ ...scene, args: ARGS_SEAM }),
      );

      then('the scene queued the task: the push exits 2', () => {
        expect(scene.pushExitCode).toEqual(2);
      });

      then('exit 2, and it names the task and each fix', () => {
        expect(result.exitCode).toEqual(2);
        expect(result.stdout).toContain(
          'release blocked: 1 radio task undelivered',
        );
        expect(result.stdout).toContain('wetsuit sizes');
        expect(result.stdout).toContain('rhx radio.task.queue drain');
        expect(
          asMasked({ output: result.stdout, repoDir: scene.repoDir }),
        ).toMatchSnapshot();
      });
    });
  });

  given('[case4] a mis-wired seam call', () => {
    const scene = useBeforeAll(async () => genScene({ slug: 'miswired' }));

    when('[t0] the seam passes a flag the gate does not read', () => {
      const result = useThen('the gate runs', () =>
        runGate({ ...scene, args: ['--branch', 'feat/book-a-lesson'] }),
      );

      then('exit 1, and stderr names the flag and the call owed', () => {
        expect(result.exitCode).toEqual(1);
        expect(result.stdout).toEqual('');
        expect(result.stderr).toContain('--branch');
        expect(result.stderr).toContain('--into, --from, --mode');
        expect(
          asMasked({ output: result.stderr, repoDir: scene.repoDir }),
        ).toMatchSnapshot();
      });
    });
  });

  given('[case5] the seam calls the gate from below the tree root', () => {
    const scene = useBeforeAll(async () => {
      const one = genScene({ slug: 'subdir' });
      const subDir = path.join(one.repoDir, 'src');
      fs.mkdirSync(subDir);
      return { ...one, subDir };
    });

    when('[t0] the gate runs in a subdirectory', () => {
      const result = useThen('the gate runs', () =>
        runGate({
          repoDir: scene.subDir,
          homeDir: scene.homeDir,
          args: ARGS_SEAM,
        }),
      );

      then('exit 1, empty stdout, and stderr names the root owed', () => {
        expect(result.exitCode).toEqual(1);
        expect(result.stdout).toEqual('');
        // the gate names the real path; the scene dir is reached through a symlink
        expect(result.stderr).toContain(fs.realpathSync(scene.repoDir));
        expect(
          asMasked({ output: result.stderr, repoDir: scene.repoDir }),
        ).toMatchSnapshot();
      });
    });
  });

  given('[case6] a consumer repo with one record the dao cannot read', () => {
    const scene = useBeforeAll(async () => {
      const one = genScene({ slug: 'unreadable' });
      const push = runRhachetSkill({
        repo: 'bhuild',
        role: 'dispatcher',
        skill: 'radio.task.push',
        args: `--via os.fileops --into sandpine/svc-rentals --title "board waxes" --description "count the bars"`,
        repoDir: one.repoDir,
        env: { HOME: one.homeDir },
        timeout: 30000,
      });
      expect(push.exitCode).toEqual(2);

      // find the record file the push wrote, then corrupt it
      const paths = findRecordPaths({ dir: one.repoDir });
      expect(paths.length).toBeGreaterThan(0);
      fs.writeFileSync(paths[0]!, '{ not json');
      return { ...one, recordPath: paths[0]! };
    });

    when('[t0] the seam calls the gate', () => {
      const result = useThen('the gate runs', () =>
        runGate({ ...scene, args: ARGS_SEAM }),
      );

      then('exit 1, empty stdout, and stderr names the record path', () => {
        expect(result.exitCode).toEqual(1);
        expect(result.stdout).toEqual('');
        expect(result.stderr).toContain(fs.realpathSync(scene.recordPath));
        expect(
          asMasked({ output: result.stderr, repoDir: scene.repoDir }),
        ).toMatchSnapshot();
      });
    });
  });

  given('[case7] a queued task, then a lifted gate, then a drain', () => {
    const scene = useBeforeAll(async () => {
      const one = genScene({ slug: 'loop' });
      pushTask({ scene: one, title: 'wetsuit sizes' });
      return one;
    });

    when('[t0] the gate runs before the drain', () => {
      const result = useThen('the gate runs', () =>
        runGate({ ...scene, args: ARGS_SEAM }),
      );

      then('exit 2: the task still waits', () => {
        expect(result.exitCode).toEqual(2);
        expect(result.stdout).toContain('wetsuit sizes');
      });
    });

    when('[t1] the human lifts the gate, the queue drains, then the gate runs', () => {
      const result = useThen('it lifts, drains, then runs', () => {
        // the human's lift, as a clone cannot make it: the org meter in the scene's home
        const dirMeter = path.join(
          scene.homeDir,
          '.rhachet/storage/repo=bhuild/role=dispatcher/.meter',
        );
        fs.mkdirSync(dirMeter, { recursive: true });
        fs.writeFileSync(
          path.join(dirMeter, 'radio.uses.org.jsonc'),
          JSON.stringify({ orgs: { sandpine: 'allowed' } }),
        );
        const drained = runRhachetSkill({
          repo: 'bhuild',
          role: 'dispatcher',
          skill: 'radio.task.queue',
          args: 'drain',
          repoDir: scene.repoDir,
          env: { HOME: scene.homeDir },
          timeout: 30000,
        });
        return {
          drained,
          gate: runGate({ ...scene, args: ARGS_SEAM }),
        };
      });

      then('the drain delivers the task', () => {
        expect(result.drained.exitCode).toEqual(0);
      });

      then('exit 0: the loop ends with the pass', () => {
        expect(result.gate.exitCode).toEqual(0);
        expect(result.gate.stdout.trim()).toEqual(
          '🦫 radio queue drained: naught undelivered',
        );
        expect(
          asMasked({ output: result.gate.stdout, repoDir: scene.repoDir }),
        ).toMatchSnapshot();
      });
    });
  });

  given('[case8] two queued tasks of mixed cause', () => {
    const scene = useBeforeAll(async () => {
      const one = genScene({ slug: 'mixed' });
      pushTask({ scene: one, title: 'wetsuit sizes' });
      pushTask({
        scene: one,
        title: 'board waxes',
        into: 'surfbeat/svc-boards',
      });

      // the gate of sandpine is open and the gate of surfbeat stays shut
      const dirMeter = path.join(
        one.homeDir,
        '.rhachet/storage/repo=bhuild/role=dispatcher/.meter',
      );
      fs.mkdirSync(dirMeter, { recursive: true });
      fs.writeFileSync(
        path.join(dirMeter, 'radio.uses.org.jsonc'),
        JSON.stringify({ orgs: { sandpine: 'allowed' } }),
      );

      // the sandpine task met an upstream auth fault: the surfbeat task waits at its shut gate
      const paths = findRecordPaths({ dir: one.repoDir });
      expect(paths.length).toEqual(2);
      const pathSandpine = paths.find((file) =>
        fs.readFileSync(file, 'utf-8').includes('wetsuit sizes'),
      );
      expect(pathSandpine).toBeDefined();
      const body = JSON.parse(fs.readFileSync(pathSandpine!, 'utf-8'));
      fs.writeFileSync(
        pathSandpine!,
        JSON.stringify({ ...body, reason: 'upstream:auth' }),
      );
      return one;
    });

    when('[t0] the seam calls the gate', () => {
      const result = useThen('the gate runs', () =>
        runGate({ ...scene, args: ARGS_SEAM }),
      );

      then('exit 2, both tasks named, each with its own cause and fix', () => {
        expect(result.exitCode).toEqual(2);
        expect(result.stdout).toContain(
          'release blocked: 2 radio tasks undelivered',
        );
        expect(result.stdout).toContain('at gate');
        expect(result.stdout).toContain('set aside (upstream:auth)');
        expect(
          asMasked({ output: result.stdout, repoDir: scene.repoDir }),
        ).toMatchSnapshot();
      });
    });
  });

  given('[case9] a queued task that sits in another route', () => {
    const scene = useBeforeAll(async () => {
      const one = genScene({ slug: 'otherroute' });
      pushTask({ scene: one, title: 'lesson reminder copy' });

      // move the record under another route's own radio dir
      const paths = findRecordPaths({ dir: one.repoDir });
      expect(paths.length).toEqual(1);
      const dirRoute = path.join(
        one.repoDir,
        '.behavior',
        'v2026_12_01.fix-lesson-reminder',
        '.radio',
      );
      fs.mkdirSync(dirRoute, { recursive: true });
      fs.renameSync(paths[0]!, path.join(dirRoute, path.basename(paths[0]!)));
      return one;
    });

    when('[t0] the seam calls the gate', () => {
      const result = useThen('the gate runs', () =>
        runGate({ ...scene, args: ARGS_SEAM }),
      );

      then('exit 2: the whole tree blocks, whichever route queued it', () => {
        expect(result.exitCode).toEqual(2);
        expect(result.stdout).toContain('lesson reminder copy');
        expect(
          asMasked({ output: result.stdout, repoDir: scene.repoDir }),
        ).toMatchSnapshot();
      });
    });
  });

  given('[case10] a queued task that is then dropped with a why', () => {
    const scene = useBeforeAll(async () => {
      const one = genScene({ slug: 'dropped' });
      pushTask({ scene: one, title: 'wetsuit sizes' });
      const paths = findRecordPaths({ dir: one.repoDir });
      expect(paths.length).toEqual(1);
      const key = path
        .basename(paths[0]!)
        .replace(/^record\./, '')
        .replace(/\.json$/, '');
      return { ...one, key };
    });

    when('[t0] the human drops the task, then the gate runs', () => {
      const result = useThen('it drops, then runs', () => {
        const dropped = runRhachetSkill({
          repo: 'bhuild',
          role: 'dispatcher',
          skill: 'radio.task.queue',
          args: `del --uuid ${scene.key} --why "superseded by a coachbook task"`,
          repoDir: scene.repoDir,
          env: { HOME: scene.homeDir },
          timeout: 30000,
        });
        return { dropped, gate: runGate({ ...scene, args: ARGS_SEAM }) };
      });

      then('the drop succeeds', () => {
        expect(result.dropped.exitCode).toEqual(0);
      });

      then('exit 0: a dropped record has left the queue', () => {
        expect(result.gate.exitCode).toEqual(0);
        expect(result.gate.stdout.trim()).toEqual(
          '🦫 radio queue drained: naught undelivered',
        );
      });
    });
  });

  given('[case11] the gate-reader runs the same read direct', () => {
    const scene = useBeforeAll(async () => {
      const one = genScene({ slug: 'reader' });
      pushTask({ scene: one, title: 'wetsuit sizes' });
      return one;
    });

    when('[t0] the human runs radio.task.queue get --when gate.release', () => {
      const result = useThen('the read runs', () => ({
        direct: runRhachetSkill({
          repo: 'bhuild',
          role: 'dispatcher',
          skill: 'radio.task.queue',
          args: 'get --when gate.release --into main --from feat/book-a-lesson --mode apply',
          repoDir: scene.repoDir,
          env: { HOME: scene.homeDir },
          timeout: 30000,
        }),
        gate: runGate({ ...scene, args: ARGS_SEAM }),
      }));

      then('exit 2, and the answer is the one the seam reads', () => {
        expect(result.direct.exitCode).toEqual(2);
        expect(result.direct.stdout).toContain(
          'release blocked: 1 radio task undelivered',
        );
        expect(result.direct.stdout).toContain(result.gate.stdout.trim());
        expect(
          asMasked({ output: result.direct.stdout, repoDir: scene.repoDir }),
        ).toMatchSnapshot();
      });
    });
  });

  given('[case14] a queued task behind a plan preview into prod', () => {
    const scene = useBeforeAll(async () => {
      const one = genScene({ slug: 'plan-prod' });
      pushTask({ scene: one, title: 'wetsuit sizes' });
      return one;
    });

    when('[t0] the seam previews a release into prod', () => {
      const result = useThen('the gate runs', () =>
        runGate({
          ...scene,
          args: [
            '--into',
            'prod',
            '--from',
            'feat/book-a-lesson',
            '--mode',
            'plan',
          ],
        }),
      );

      then('exit 2: a plan call blocks on the same queue an apply does', () => {
        expect(result.exitCode).toEqual(2);
        expect(result.stdout).toContain(
          'release blocked: 1 radio task undelivered',
        );
      });
    });
  });

  given('[case12] the seam calls with other values of its own flags', () => {
    const scene = useBeforeAll(async () => genScene({ slug: 'values' }));

    when('[t0] a plan preview into prod', () => {
      const result = useThen('the gate runs', () =>
        runGate({
          ...scene,
          args: [
            '--into',
            'prod',
            '--from',
            'feat/book-a-lesson',
            '--mode',
            'plan',
          ],
        }),
      );

      then('exit 0: plan and prod are well formed calls', () => {
        expect(result.exitCode).toEqual(0);
        expect(result.stdout.trim()).toEqual(
          '🦫 radio queue drained: naught undelivered',
        );
      });
    });

    when('[t1] a detached HEAD sends an empty --from', () => {
      const result = useThen('the gate runs', () =>
        runGate({
          ...scene,
          args: ['--into', 'main', '--from', '', '--mode', 'apply'],
        }),
      );

      then('exit 0: the verdict reads no branch', () => {
        expect(result.exitCode).toEqual(0);
        expect(result.stdout.trim()).toEqual(
          '🦫 radio queue drained: naught undelivered',
        );
        expect(result.stderr).toEqual('');
      });
    });

    when('[t2] the seam passes a help flag', () => {
      const result = useThen('the gate runs', () =>
        runGate({ ...scene, args: ['--help'] }),
      );

      then('exit 1, never the help text that reads as a pass', () => {
        expect(result.exitCode).toEqual(1);
        expect(result.stdout).toEqual('');
        expect(
          asMasked({ output: result.stderr, repoDir: scene.repoDir }),
        ).toMatchSnapshot();
      });
    });

    when('[t3] the seam passes a stray positional', () => {
      const result = useThen('the gate runs', () =>
        runGate({ ...scene, args: ['extra', ...ARGS_SEAM] }),
      );

      then('exit 1, and stderr names the positional', () => {
        expect(result.exitCode).toEqual(1);
        expect(result.stdout).toEqual('');
        expect(
          asMasked({ output: result.stderr, repoDir: scene.repoDir }),
        ).toMatchSnapshot();
      });
    });

    when('[t4] the seam passes a value outside its set', () => {
      const result = useThen('the gate runs', () =>
        runGate({
          ...scene,
          args: ['--into', 'dev', '--from', 'feat/book-a-lesson', '--mode', 'apply'],
        }),
      );

      then('exit 1, and stderr names the value and its set', () => {
        expect(result.exitCode).toEqual(1);
        expect(result.stdout).toEqual('');
        expect(
          asMasked({ output: result.stderr, repoDir: scene.repoDir }),
        ).toMatchSnapshot();
      });
    });
  });
});
