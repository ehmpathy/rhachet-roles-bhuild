import * as fs from 'fs';
import { MalfunctionError } from 'helpful-errors';
import * as os from 'os';
import * as path from 'path';
import { genTempDir, given, then, useBeforeAll, useThen, when } from 'test-fns';

import { RadioChannel } from '@src/domain.objects/RadioChannel';
import { RadioTaskRepo } from '@src/domain.objects/RadioTaskRepo';
import { setRadioTaskRecordFromPush } from '@src/domain.operations/radio/record/setRadioTaskRecordFromPush';
import { asCliMalfunctionOutput } from '@src/infra/cli/asCliMalfunctionOutput';

import { cliRadioTaskQueue } from './radioTaskQueue';

/**
 * .what = the release gate `get --when gate.release`, through the cli contract a seam calls
 * .why  = the gate must pass on a drained tree, refuse (exit 2) while a task is undelivered, and
 *         malfunction (exit 1) rather than pass falsely on a record it cannot read, a mis-wired
 *         call, or a cwd below the worktree root
 *
 * .note = each scene is a temp git worktree with a temp HOME, so no ambient record or
 *         radio.uses config is read
 */
describe('radio.task.queue.gate-release.integration — the release gate', () => {
  const repoRentals = new RadioTaskRepo({
    owner: 'sandpine',
    name: 'svc-rentals',
  });
  const authEnv = 'as-robot:env(RADIO_GATE_TEST_TOKEN)';

  const genScene = (input: { slug: string }) => ({
    cwd: genTempDir({ slug: input.slug, git: true }),
    homeDir: genTempDir({ slug: `${input.slug}-home` }),
  });

  // a queued record, unsent, in the dir of one route (or the unbound home)
  const setQueuedRecord = (input: {
    scene: { cwd: string };
    route: string | null;
    title: string;
    repo?: RadioTaskRepo;
    via?: RadioChannel;
  }) =>
    setRadioTaskRecordFromPush(
      {
        push: {
          repo: input.repo ?? repoRentals,
          via: input.via ?? RadioChannel.GH_ISSUES,
          auth: authEnv,
          idem: null,
          title: input.title,
          description: `details for ${input.title}`,
          exid: null,
          status: null,
        },
      },
      {
        dir: path.join(
          input.scene.cwd,
          '.behavior',
          input.route ?? '',
          '.radio',
        ),
        cwd: input.scene.cwd,
      },
    ).record;

  // the radio.uses gate of each org, set in a scene's home; an unset org reads as blocked
  const setSceneGates = (input: {
    scene: { homeDir: string };
    orgs: Record<string, 'allowed' | 'blocked'>;
  }): void => {
    const dirMeter = path.join(
      input.scene.homeDir,
      '.rhachet/storage/repo=bhuild/role=dispatcher/.meter',
    );
    fs.mkdirSync(dirMeter, { recursive: true });
    fs.writeFileSync(
      path.join(dirMeter, 'radio.uses.org.jsonc'),
      JSON.stringify({ orgs: input.orgs }),
    );
  };

  // rewrite fields of an unbound record on disk: the fate a drain would have written
  const setRecordFields = (input: {
    scene: { cwd: string };
    key: string;
    fields: Record<string, string>;
  }): void => {
    const file = path.join(
      input.scene.cwd,
      '.behavior',
      '.radio',
      `record.${input.key}.json`,
    );
    const body = JSON.parse(fs.readFileSync(file, 'utf8'));
    fs.writeFileSync(file, JSON.stringify({ ...body, ...input.fields }));
  };

  // run the cli in a scene, at a dir; capture stdout, exit code, thrown error
  //
  // .mock = console.log, observed and never replaced: the spy only collects each printed line
  // .why  = the cli prints through console.log; the fs and the radio records under test are real
  // .real = gate.git.release.radio-queue-drained.acceptance.test.ts spawns the built gate file
  const runCli = async (input: {
    scene: { cwd: string; homeDir: string };
    at?: string;
    argvTail: string[];
  }): Promise<{ stdout: string; exitCode: number; error: Error | null }> => {
    const argvBefore = process.argv;
    const envBefore = process.env;
    const cwdBefore = process.cwd();
    const exitCodeBefore = process.exitCode;
    const lines: string[] = [];
    const logSpy = jest
      .spyOn(console, 'log')
      .mockImplementation((...args: unknown[]) => {
        lines.push(args.join(' '));
      });
    process.argv = ['node', ...input.argvTail];
    process.env = { ...envBefore, HOME: input.scene.homeDir };
    process.exitCode = 0;
    process.chdir(input.at ?? input.scene.cwd);
    try {
      const error = await cliRadioTaskQueue().then(
        () => null,
        (thrown: unknown) => {
          if (thrown instanceof Error) return thrown;
          throw thrown;
        },
      );
      return {
        stdout: lines.join('\n'),
        exitCode: Number(process.exitCode ?? 0),
        error,
      };
    } finally {
      process.argv = argvBefore;
      process.env = envBefore;
      process.exitCode = exitCodeBefore;
      process.chdir(cwdBefore);
      logSpy.mockRestore();
    }
  };

  // the call the seam makes
  const ARGV_SEAM = [
    'get',
    '--when',
    'gate.release',
    '--into',
    'main',
    '--from',
    'feat/book-a-lesson',
    '--mode',
    'apply',
  ];
  const runGate = async (input: {
    scene: { cwd: string; homeDir: string };
    at?: string;
    argvTail?: string[];
  }) =>
    runCli({
      scene: input.scene,
      at: input.at,
      argvTail: input.argvTail ?? ARGV_SEAM,
    });

  // keys are random; mask them so a snapshot is stable
  const asMasked = (input: { stdout: string }): string =>
    input.stdout.replace(/[0-9a-f]{16}/g, '<uuid>');

  // a render names temp paths and random keys, and trails stack frames that name this machine;
  // drop the frames and mask both so a snapshot is stable
  const asMaskedRender = (input: { render: string }): string =>
    input.render
      .split('\n')
      .filter((line) => !/^\s+at /.test(line))
      .join('\n')
      .replace(/[0-9a-f]{16}/g, '<uuid>')
      .replace(
        new RegExp(
          os.tmpdir().replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '[^\\s)]*',
          'g',
        ),
        '<tmp>',
      );

  given('[case1] a tree with no .radio dir', () => {
    const scene = useBeforeAll(async () => genScene({ slug: 'gate-c1' }));

    when('[t0] the seam calls the gate', () => {
      const result = useThen('it runs', async () => runGate({ scene }));

      then('exit 0, naught undelivered', () => {
        expect(result.error).toBeNull();
        expect(result.exitCode).toEqual(0);
        expect(result.stdout).toEqual(
          '🦫 radio queue drained: naught undelivered',
        );
        expect(asMasked({ stdout: result.stdout })).toMatchSnapshot();
      });
    });
  });

  given('[case1c] a drained tree, called with an empty --from', () => {
    const scene = useBeforeAll(async () => genScene({ slug: 'gate-c1c' }));

    when(
      '[t0] the seam sends `--from ""`, as a detached HEAD has no branch',
      () => {
        const result = useThen('it runs', async () =>
          runGate({
            scene,
            argvTail: ['get', '--when', 'gate.release', '--from', ''],
          }),
        );

        then(
          'exit 0: the verdict reads no branch, so an empty one is no fault',
          () => {
            expect(result.error).toBeNull();
            expect(result.exitCode).toEqual(0);
            expect(result.stdout).toEqual(
              '🦫 radio queue drained: naught undelivered',
            );
          },
        );
      },
    );
  });

  given('[case1b] a drained tree whose radio.uses meter cannot be read', () => {
    const scene = useBeforeAll(async () => {
      const one = genScene({ slug: 'gate-c1b' });
      // a dir where the meter file belongs: any read of it faults with EISDIR
      fs.mkdirSync(
        path.join(
          one.homeDir,
          '.rhachet/storage/repo=bhuild/role=dispatcher/.meter/radio.uses.org.jsonc',
        ),
        { recursive: true },
      );
      return one;
    });

    when('[t0] the seam calls the gate', () => {
      const result = useThen('it runs', async () => runGate({ scene }));

      then('exit 0: a drained tree needs no meter to pass', () => {
        expect(result.error).toBeNull();
        expect(result.exitCode).toEqual(0);
        expect(result.stdout).toEqual(
          '🦫 radio queue drained: naught undelivered',
        );
      });
    });
  });

  given('[case3] a tree with one queued task', () => {
    const scene = useBeforeAll(async () => {
      const one = genScene({ slug: 'gate-c3' });
      const record = setQueuedRecord({
        scene: one,
        route: null,
        title: 'wetsuit sizes',
      });
      return { ...one, key: record.key };
    });

    when('[t0] the seam calls the gate', () => {
      const result = useThen('it runs', async () => runGate({ scene }));

      then('exit 2, the task and each fix named', () => {
        expect(result.error).toBeNull();
        expect(result.exitCode).toEqual(2);
        expect(result.stdout).toContain(
          'release blocked: 1 radio task undelivered',
        );
        expect(result.stdout).toContain('wetsuit sizes');
        expect(result.stdout).toContain(scene.key);
        expect(result.stdout).toContain('sandpine/svc-rentals');
        expect(result.stdout).toContain('rhx radio.task.queue drain');
        expect(result.stdout).toContain(
          'rhx radio.task.queue set --uuid <uuid> --auth as-human',
        );
        expect(result.stdout).toContain(
          'rhx radio.task.queue del --uuid <uuid> --why "<why>"',
        );
        expect(asMasked({ stdout: result.stdout })).toMatchSnapshot();
      });
    });

    when('[t1] the call carries only some of the seam flags', () => {
      const result = useThen('it runs', async () =>
        runGate({ scene, argvTail: ['get', '--when', 'gate.release'] }),
      );

      then('the verdict is the same: exit 2', () => {
        expect(result.exitCode).toEqual(2);
        expect(result.stdout).toContain('wetsuit sizes');
      });
    });
  });

  given('[case2] a tree whose one queued task is then dropped', () => {
    const scene = useBeforeAll(async () => {
      const one = genScene({ slug: 'gate-c2' });
      const record = setQueuedRecord({
        scene: one,
        route: null,
        title: 'board rentals open friday',
      });
      return { ...one, key: record.key };
    });

    when('[t0] the task is dropped with a why, then the gate runs', () => {
      const result = useThen('it drops, then runs', async () => {
        await runCli({
          scene,
          argvTail: [
            'del',
            '--uuid',
            scene.key,
            '--why',
            'superseded by a coachbook task',
          ],
        });
        return runGate({ scene });
      });

      then('exit 0: a dropped record has left the queue', () => {
        expect(result.exitCode).toEqual(0);
        expect(result.stdout).toEqual(
          '🦫 radio queue drained: naught undelivered',
        );
      });
    });
  });

  given('[case2b] a tree whose one queued task is then drained', () => {
    const scene = useBeforeAll(async () => {
      const one = genScene({ slug: 'gate-c2b' });
      setSceneGates({ scene: one, orgs: { sandpine: 'allowed' } });
      setQueuedRecord({
        scene: one,
        route: null,
        title: 'wetsuit sizes',
        via: RadioChannel.OS_FILEOPS,
      });
      return one;
    });

    when('[t0] the gate runs before the drain', () => {
      const result = useThen('it runs', async () => runGate({ scene }));

      then('exit 2: the task still waits', () => {
        expect(result.exitCode).toEqual(2);
        expect(result.stdout).toContain('wetsuit sizes');
        expect(result.stdout).not.toContain('lift it (human)');
        expect(asMasked({ stdout: result.stdout })).toMatchSnapshot();
      });
    });

    when('[t1] the queue is drained, then the gate runs', () => {
      const result = useThen('it drains, then runs', async () => {
        const drained = await runCli({ scene, argvTail: ['drain'] });
        return { drained, gate: await runGate({ scene }) };
      });

      then('the drain delivers the task', () => {
        expect(result.drained.error).toBeNull();
        expect(result.drained.exitCode).toEqual(0);
      });

      then('exit 0: a delivered task has left the queue', () => {
        expect(result.gate.exitCode).toEqual(0);
        expect(result.gate.stdout).toEqual(
          '🦫 radio queue drained: naught undelivered',
        );
      });
    });
  });

  given('[case2c] a tree whose queued task sits behind a shut gate', () => {
    const scene = useBeforeAll(async () => {
      const one = genScene({ slug: 'gate-c2c' });
      setQueuedRecord({
        scene: one,
        route: null,
        title: 'wetsuit sizes',
        via: RadioChannel.OS_FILEOPS,
      });
      return one;
    });

    when('[t0] the queue is drained, then the gate runs', () => {
      const result = useThen('it drains, then runs', async () => {
        const drained = await runCli({ scene, argvTail: ['drain'] });
        return { drained, gate: await runGate({ scene }) };
      });

      then('the drain sends none, and the gate still refuses', () => {
        expect(result.drained.exitCode).toEqual(2);
        expect(result.gate.exitCode).toEqual(2);
        expect(result.gate.stdout).toContain('wetsuit sizes');
        expect(result.gate.stdout).toContain('lift it (human)');
        expect(asMasked({ stdout: result.gate.stdout })).toMatchSnapshot();
      });
    });
  });

  given('[case4] a tree with two queued tasks', () => {
    const scene = useBeforeAll(async () => {
      const one = genScene({ slug: 'gate-c4' });
      setQueuedRecord({ scene: one, route: null, title: 'wetsuit sizes' });
      setQueuedRecord({
        scene: one,
        route: null,
        title: 'board rentals open friday',
      });
      return one;
    });

    when('[t0] the seam calls the gate', () => {
      const result = useThen('it runs', async () => runGate({ scene }));

      then('exit 2, both tasks named under one header and one fix list', () => {
        expect(result.exitCode).toEqual(2);
        expect(result.stdout).toContain(
          'release blocked: 2 radio tasks undelivered',
        );
        expect(result.stdout).toContain('wetsuit sizes');
        expect(result.stdout).toContain('board rentals open friday');
        expect(result.stdout.match(/fix, pick one per record/g)).toHaveLength(
          1,
        );
        expect(asMasked({ stdout: result.stdout })).toMatchSnapshot();
      });
    });
  });

  given('[case4b] a tree with two tasks, set aside and at a gate', () => {
    const scene = useBeforeAll(async () => {
      const one = genScene({ slug: 'gate-c4b' });
      setSceneGates({
        scene: one,
        orgs: { sandpine: 'allowed', surfbeat: 'blocked' },
      });
      setQueuedRecord({
        scene: one,
        route: null,
        title: 'wetsuit sizes',
        repo: new RadioTaskRepo({ owner: 'surfbeat', name: 'svc-leads' }),
      });
      const setAside = setQueuedRecord({
        scene: one,
        route: null,
        title: 'board rentals open friday',
      });
      setRecordFields({
        scene: one,
        key: setAside.key,
        fields: { reason: 'upstream:auth' },
      });
      return one;
    });

    when('[t0] the seam calls the gate', () => {
      const result = useThen('it runs', async () => runGate({ scene }));

      then('exit 2, each task names its own cause', () => {
        expect(result.exitCode).toEqual(2);
        expect(result.stdout).toContain('waits: set aside (upstream:auth)');
        expect(result.stdout).toContain('waits: held at gate');
        expect(asMasked({ stdout: result.stdout })).toMatchSnapshot();
      });
    });
  });

  given('[case5] a tree with a record file that is not valid json', () => {
    const scene = useBeforeAll(async () => {
      const one = genScene({ slug: 'gate-c5' });
      const dir = path.join(one.cwd, '.behavior', '.radio');
      fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(
        path.join(dir, 'record.98caa36a47a037c0.json'),
        '{"key":',
      );
      return one;
    });

    when('[t0] the seam calls the gate', () => {
      const result = useThen('it runs', async () => runGate({ scene }));

      then('a malfunction that names the record and its repair', () => {
        expect(result.error).toBeInstanceOf(MalfunctionError);
        expect(result.stdout).toEqual('');
        expect(result.error?.message).toContain('could not be read');
        const render = asCliMalfunctionOutput({
          error: result.error as MalfunctionError,
        });
        expect(render).toContain('record.98caa36a47a037c0.json');
        expect(asMaskedRender({ render })).toMatchSnapshot();
      });
    });
  });

  given('[case5b] a tree with a record the fs cannot read', () => {
    const scene = useBeforeAll(async () => {
      const one = genScene({ slug: 'gate-c5b' });
      const dir = path.join(one.cwd, '.behavior', '.radio');

      // a directory seated where the record file belongs: the fs read itself throws (EISDIR)
      fs.mkdirSync(path.join(dir, 'record.98caa36a47a037c0.json'), {
        recursive: true,
      });
      return one;
    });

    when('[t0] the seam calls the gate', () => {
      const result = useThen('it runs', async () => runGate({ scene }));

      then('a malfunction that names the record, never a pass', () => {
        expect(result.error).toBeInstanceOf(MalfunctionError);
        expect(result.stdout).toEqual('');
        expect(result.error?.message).toContain('could not be read');
        const render = asCliMalfunctionOutput({
          error: result.error as MalfunctionError,
        });
        expect(render).toContain('record.98caa36a47a037c0.json');
        expect(asMaskedRender({ render })).toMatchSnapshot();
      });
    });
  });

  given('[case6] a tree whose queued task sits in another route', () => {
    const scene = useBeforeAll(async () => {
      const one = genScene({ slug: 'gate-c6' });
      setQueuedRecord({
        scene: one,
        route: 'v2026_12_01.fix-lesson-reminder',
        title: 'lesson reminder copy',
      });
      return one;
    });

    when('[t0] the seam calls the gate', () => {
      const result = useThen('it runs', async () => runGate({ scene }));

      then('exit 2: the whole tree blocks, whichever route queued it', () => {
        expect(result.exitCode).toEqual(2);
        expect(result.stdout).toContain('lesson reminder copy');
        expect(asMasked({ stdout: result.stdout })).toMatchSnapshot();
      });
    });
  });

  given('[case7] a tree whose records are delivered or refused', () => {
    const scene = useBeforeAll(async () => {
      const one = genScene({ slug: 'gate-c7' });
      const delivered = setQueuedRecord({
        scene: one,
        route: null,
        title: 'wetsuit sizes',
      });
      const refused = setQueuedRecord({
        scene: one,
        route: null,
        title: 'board rentals open friday',
      });
      setRecordFields({
        scene: one,
        key: delivered.key,
        fields: { recordStatus: 'DELIVERED' },
      });
      setRecordFields({
        scene: one,
        key: refused.key,
        fields: { recordStatus: 'REFUSED' },
      });
      return one;
    });

    when('[t0] the seam calls the gate', () => {
      const result = useThen('it runs', async () => runGate({ scene }));

      then('exit 0: only a QUEUED record blocks the release', () => {
        expect(result.error).toBeNull();
        expect(result.exitCode).toEqual(0);
        expect(result.stdout).toEqual(
          '🦫 radio queue drained: naught undelivered',
        );
      });
    });
  });

  given('[case9] a mis-called gate', () => {
    const scene = useBeforeAll(async () => {
      const one = genScene({ slug: 'gate-c9' });
      setQueuedRecord({ scene: one, route: null, title: 'wetsuit sizes' });
      fs.mkdirSync(path.join(one.cwd, 'src', 'domain.operations'), {
        recursive: true,
      });
      return one;
    });

    when('[t0] the cwd is below the worktree root', () => {
      const result = useThen('it runs', async () =>
        runGate({
          scene,
          at: path.join(scene.cwd, 'src', 'domain.operations'),
        }),
      );

      then('a malfunction, not a false pass: it names the root it owes', () => {
        expect(result.error).toBeInstanceOf(MalfunctionError);
        expect(result.stdout).toEqual('');
        expect(result.error?.message).toContain(
          'must run at the worktree root',
        );
        expect(result.error?.message).toContain('cd ');
        expect(
          asMaskedRender({
            render: asCliMalfunctionOutput({
              error: result.error as MalfunctionError,
            }),
          }),
        ).toMatchSnapshot();
      });
    });

    when('[t1] the seam passes a flag the gate does not read', () => {
      const result = useThen('it runs', async () =>
        runGate({
          scene,
          argvTail: [
            'get',
            '--when',
            'gate.release',
            '--branch',
            'feat/book-a-lesson',
          ],
        }),
      );

      then('a malfunction that names the flag and the call owed', () => {
        expect(result.error).toBeInstanceOf(MalfunctionError);
        expect(result.error?.message).toContain('a flag it does not read');
        expect(result.error?.message).toContain('--branch');
        expect(result.error?.message).toContain('--into, --from, --mode');
        expect(
          asMaskedRender({
            render: asCliMalfunctionOutput({
              error: result.error as MalfunctionError,
            }),
          }),
        ).toMatchSnapshot();
      });
    });

    when('[t2] the seam passes a stray positional', () => {
      const result = useThen('it runs', async () =>
        runGate({
          scene,
          argvTail: ['get', 'extra', '--when', 'gate.release'],
        }),
      );

      then(
        'a malfunction (exit 1), never a refusal that reads as a queue',
        () => {
          expect(result.error).toBeInstanceOf(MalfunctionError);
          expect(result.stdout).toEqual('');
          expect(result.error?.message).toContain(
            'a positional it does not read',
          );
          expect(result.error?.message).toContain('extra');
          expect(
            asMaskedRender({
              render: asCliMalfunctionOutput({
                error: result.error as MalfunctionError,
              }),
            }),
          ).toMatchSnapshot();
        },
      );
    });

    when('[t3] the seam passes a help flag', () => {
      const result = useThen('it runs', async () =>
        runGate({
          scene,
          argvTail: ['get', '--when', 'gate.release', '--help'],
        }),
      );

      then('a malfunction, never the help text that reads as a pass', () => {
        expect(result.error).toBeInstanceOf(MalfunctionError);
        expect(result.stdout).toEqual('');
        expect(result.error?.message).toContain('a flag it does not read');
        expect(result.error?.message).toContain('--help');
        expect(
          asMaskedRender({
            render: asCliMalfunctionOutput({
              error: result.error as MalfunctionError,
            }),
          }),
        ).toMatchSnapshot();
      });
    });

    when('[t4] the seam passes a value outside its set', () => {
      const result = useThen('it runs', async () =>
        runGate({
          scene,
          argvTail: ['get', '--when', 'gate.release', '--into', 'dev'],
        }),
      );

      then('a malfunction that names the value and its set', () => {
        expect(result.error).toBeInstanceOf(MalfunctionError);
        expect(result.error?.message).toContain('--into dev');
        expect(result.error?.message).toContain('--into main|prod');
        expect(
          asMaskedRender({
            render: asCliMalfunctionOutput({
              error: result.error as MalfunctionError,
            }),
          }),
        ).toMatchSnapshot();
      });
    });

    when('[t5] the seam passes a mode outside its set', () => {
      const result = useThen('it runs', async () =>
        runGate({
          scene,
          argvTail: ['get', '--when', 'gate.release', '--mode', 'dev'],
        }),
      );

      then('a malfunction that names the value and its set', () => {
        expect(result.error).toBeInstanceOf(MalfunctionError);
        expect(result.error?.message).toContain('--mode dev');
        expect(result.error?.message).toContain('--mode plan|apply');
        expect(
          asMaskedRender({
            render: asCliMalfunctionOutput({
              error: result.error as MalfunctionError,
            }),
          }),
        ).toMatchSnapshot();
      });
    });
  });

  given('[case8] a get that carries seam flags but no gate mode', () => {
    const scene = useBeforeAll(async () => genScene({ slug: 'gate-c8' }));

    when('[t0] the queue runs', () => {
      const result = useThen('it runs', async () =>
        runGate({ scene, argvTail: ['get', '--into', 'main'] }),
      );

      then('a constraint that names the mode to add', () => {
        expect(result.error?.message).toContain('--when gate.release');
        expect(result.error?.message).toMatchSnapshot();
      });
    });
  });
});
