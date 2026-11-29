/**
 * .what = clamps `pioneer.peer.check`, the onBoot notice that names an absent
 *         peer role, and the shared `role.peer.check` it dispatches to
 *
 * .why  = the pioneer composes with the navigator. a pioneer booted alone must
 *         learn so at boot, with the exact install + link + enroll commands; a
 *         pioneer booted with its peer must hear naught. and a boot hook must
 *         never halt the session, so both branches exit 0
 *
 * .how  = hermetic. each case runs the real skill in a temp repo dir, with or
 *         without `.agent/repo=bhrain/role=navigator` on disk
 *         (rule.require.hermetic-tests)
 */
import { spawnSync } from 'child_process';
import { existsSync, mkdirSync, realpathSync, writeFileSync } from 'fs';
import { join } from 'path';
import { given, then, useBeforeAll, when } from 'test-fns';

import { getPeerDefaultsOfWrapper } from '../../.test/getPeerDefaultsOfWrapper';
import { tempDirs } from '../../.test/tempDirs';
import { PEERS_OF_PIONEER, ROLE_PIONEER } from '../getPioneerRole';

const PATH_CHECK = join(__dirname, 'pioneer.peer.check.sh');

/** the dispatch triple rhachet puts ahead of a skill's own args */
const ARGS_RHACHET = [
  '--repo',
  'bhuild',
  '--role',
  'pioneer',
  '--skill',
  'pioneer.peer.check',
];

/** the peers the pioneer's onBoot hook passes, from its one declaration */
const ARGS_PEERS = PEERS_OF_PIONEER.flatMap((peer) => ['--peer', peer]);

/** the shared check the wrapper dispatches to, for the cases no wrapper reaches */
const PATH_SHARED = join(
  __dirname,
  '..',
  '..',
  '.shared',
  'skills',
  'role.peer.check.sh',
);

/**
 * .what = run the check from a temp repo root
 * .why  = one spawn for every case. `via: 'boot'` passes rhachet's dispatch
 *         triple and the hook's peers, as the onBoot hook does; `via: 'direct'`
 *         passes the args alone to the wrapper, as a human who types the
 *         command; `via: 'shared'` calls the shared check with `--for` and no
 *         default peers, the shape no wrapper sends; `via: 'bare'` calls the
 *         shared check with `extra` alone, not even `--for`
 */
const runCheck = (input: {
  cwd: string;
  via: 'boot' | 'direct' | 'shared' | 'bare';
  extra: string[];
}): { status: number | null; stdout: string; stderr: string } => {
  const head = {
    boot: [PATH_CHECK, ...ARGS_RHACHET, ...ARGS_PEERS],
    direct: [PATH_CHECK],
    shared: [PATH_SHARED, '--for', 'pioneer'],
    bare: [PATH_SHARED],
  }[input.via];
  const result = spawnSync('bash', [...head, ...input.extra], {
    cwd: input.cwd,
    encoding: 'utf8',
  });
  return {
    status: result.status,
    stdout: result.stdout,
    stderr: result.stderr,
  };
};

describe('pioneer.peer.check', () => {
  afterAll(() => {
    tempDirs.delAll();
  });

  given('[case1] a pnpm repo where bhrain/navigator is not linked', () => {
    when('[t0] the check runs at boot, bhrain not installed', () => {
      const run = useBeforeAll(async () => {
        const repo = tempDirs.genOne({ slug: 'pioneer-peer-absent' });
        writeFileSync(join(repo, 'pnpm-lock.yaml'), '');
        return runCheck({ cwd: repo, via: 'boot', extra: [] });
      });

      then('it exits 0, so the boot is never halted', () => {
        expect(run.status).toEqual(0);
      });

      then(
        'it names the absent peer, and the install, link, and enroll that fix it',
        () => {
          expect(run.stdout).toContain(
            '🟡 pioneer composes bhrain/navigator, which is not linked here',
          );
          expect(run.stdout).toContain('pnpm add -D rhachet-roles-bhrain');
          expect(run.stdout).toContain('rhx init --roles +navigator');
          expect(run.stdout).toContain(
            '└─ rhx enroll claude --roles +pioneer,+navigator\n   │     └─ this starts a fresh session',
          );
        },
      );

      then('each fix line is a whole command, so a paste of it runs', () => {
        // a caveat on the command line (`… (starts a fresh session)`) is a
        // shell syntax error once pasted; every caveat rides as a child branch
        const commands = [
          ...run.stdout.matchAll(
            /(?:─|re-check:) ((?:rhx|pnpm|npm|yarn) .*)$/gm,
          ),
        ].map((match) => match[1]!);
        expect(commands.length).toBeGreaterThanOrEqual(4);
        expect(commands.filter((command) => /[()]/.test(command))).toEqual([]);
      });

      then('it names the re-check a human can run by hand', () => {
        expect(run.stdout).toContain(
          're-check: rhx pioneer.peer.check --peer bhrain/navigator',
        );
      });

      then('the notice reads as reviewed, under the attention mark', () => {
        // 🟡, never ✋: ✋ marks a ConstraintError, and this notice exits 0
        expect(run.stdout).toContain('🟡 pioneer composes bhrain/navigator');
        expect(run.stdout).not.toContain('✋');
        expect(run.stdout).toMatchSnapshot();
      });
    });

    when('[t1] bhrain is declared but navigator is not linked', () => {
      const run = useBeforeAll(async () => {
        const repo = tempDirs.genOne({ slug: 'pioneer-peer-installed' });
        writeFileSync(join(repo, 'pnpm-lock.yaml'), '');
        writeFileSync(
          join(repo, 'package.json'),
          JSON.stringify({
            devDependencies: { 'rhachet-roles-bhrain': '0.44.0' },
          }),
        );
        mkdirSync(join(repo, 'node_modules', 'rhachet-roles-bhrain'), {
          recursive: true,
        });
        return runCheck({ cwd: repo, via: 'boot', extra: [] });
      });

      then('it names the link and the enroll, and no install', () => {
        expect(run.status).toEqual(0);
        expect(run.stdout).toContain('rhx init --roles +navigator');
        expect(run.stdout).not.toContain(' add -D');
        expect(run.stdout).toMatchSnapshot();
      });
    });

    when(
      '[t2] bhrain sits in node_modules, hoisted, but package.json does not declare it',
      () => {
        const run = useBeforeAll(async () => {
          const repo = tempDirs.genOne({ slug: 'pioneer-peer-hoisted' });
          writeFileSync(join(repo, 'pnpm-lock.yaml'), '');
          writeFileSync(
            join(repo, 'package.json'),
            JSON.stringify({
              devDependencies: { 'rhachet-roles-bhuild': '*' },
            }),
          );
          mkdirSync(join(repo, 'node_modules', 'rhachet-roles-bhrain'), {
            recursive: true,
          });
          return runCheck({ cwd: repo, via: 'boot', extra: [] });
        });

        then(
          'it names the install: `rhx init --roles` finds a role only in a declared dep',
          () => {
            expect(run.status).toEqual(0);
            expect(run.stdout).toContain('pnpm add -D rhachet-roles-bhrain');
            expect(run.stdout).toContain('rhx init --roles +navigator');
          },
        );

        then('the notice reads as reviewed', () => {
          expect(run.stdout).toMatchSnapshot();
        });
      },
    );

    when('[t3] package.json is not readable json', () => {
      const run = useBeforeAll(async () => {
        const repo = tempDirs.genOne({ slug: 'pioneer-peer-badpkg' });
        writeFileSync(join(repo, 'pnpm-lock.yaml'), '');
        writeFileSync(join(repo, 'package.json'), '{ not json');
        return { ...runCheck({ cwd: repo, via: 'boot', extra: [] }), repo };
      });

      then('the stderr reads as reviewed', () => {
        // .note = the temp dir and node's own parse words vary per run and per node release
        expect(
          run.stderr
            .split(realpathSync(run.repo))
            .join('<repo>')
            .split(run.repo)
            .join('<repo>')
            .replace(
              /cannot be read as json \(.*\)/,
              'cannot be read as json (<parse error>)',
            ),
        ).toMatchSnapshot();
      });

      then('it never halts the boot', () => {
        expect(run.status).toEqual(0);
      });

      then(
        'it names the unreadable package.json and its repair on stderr, never as "undeclared"',
        () => {
          expect(run.stderr).toContain('💥 MalfunctionError:');
          expect(run.stderr).toContain('cannot be read as json');
          expect(run.stderr).toContain('fix: repair that package.json');
        },
      );

      then(
        'it offers no install line, which would not repair it, and still names the link and enroll',
        () => {
          expect(run.stdout).not.toContain(' add -D');
          expect(run.stdout).toContain('rhx init --roles +navigator');
          expect(run.stdout).toContain(
            'rhx enroll claude --roles +pioneer,+navigator',
          );
        },
      );
    });
  });

  given('[case1a] a repo of each package manager, bhrain absent', () => {
    const cases = [
      {
        files: ['yarn.lock'],
        install: 'yarn add -D rhachet-roles-bhrain',
      },
      { files: [], install: 'npm install -D rhachet-roles-bhrain' },
      {
        files: ['pnpm-lock.yaml', 'pnpm-workspace.yaml'],
        install: 'pnpm add -D -w rhachet-roles-bhrain',
      },
    ];
    cases.map((thisCase, index) =>
      when(
        `[t${index}] the repo holds ${thisCase.files.join(' + ') || 'no lockfile'}`,
        () => {
          const run = useBeforeAll(async () => {
            const repo = tempDirs.genOne({ slug: 'pioneer-peer-pm' });
            thisCase.files.forEach((file) =>
              writeFileSync(join(repo, file), ''),
            );
            return runCheck({ cwd: repo, via: 'boot', extra: [] });
          });

          then('the install is in that package manager', () => {
            expect(run.status).toEqual(0);
            expect(run.stdout).toContain(thisCase.install);
          });

          then('the notice reads as reviewed', () => {
            expect(run.stdout).toMatchSnapshot();
          });
        },
      ),
    );
  });

  given('[case1b] a repo where navigator is linked at the root', () => {
    when('[t0] the check runs from a subdir of the repo', () => {
      const run = useBeforeAll(async () => {
        const repo = tempDirs.genOne({ slug: 'pioneer-peer-subdir' });
        spawnSync('git', ['init', '--quiet'], { cwd: repo });
        mkdirSync(join(repo, '.agent', 'repo=bhrain', 'role=navigator'), {
          recursive: true,
        });
        const subdir = join(repo, 'src', 'deep');
        mkdirSync(subdir, { recursive: true });
        return runCheck({ cwd: subdir, via: 'boot', extra: [] });
      });

      then('it reads the root and says naught, never a false notice', () => {
        expect(run.status).toEqual(0);
        expect(run.stdout).toEqual('');
      });
    });

    when(
      '[t1] the repo is a package of a monorepo, linked at its own dir',
      () => {
        const run = useBeforeAll(async () => {
          const mono = tempDirs.genOne({ slug: 'pioneer-peer-monorepo' });
          spawnSync('git', ['init', '--quiet'], { cwd: mono });
          const pkg = join(mono, 'packages', 'app');
          mkdirSync(join(pkg, '.agent', 'repo=bhrain', 'role=navigator'), {
            recursive: true,
          });
          return runCheck({ cwd: pkg, via: 'boot', extra: [] });
        });

        then(
          'it reads the nearest .agent, not the git root, and says naught',
          () => {
            expect(run.status).toEqual(0);
            expect(run.stdout).toEqual('');
          },
        );
      },
    );
  });

  given('[case2] a repo where bhrain/navigator is linked', () => {
    when('[t0] the check runs at boot', () => {
      const run = useBeforeAll(async () => {
        const repo = tempDirs.genOne({ slug: 'pioneer-peer-linked' });
        mkdirSync(join(repo, '.agent', 'repo=bhrain', 'role=navigator'), {
          recursive: true,
        });
        return runCheck({ cwd: repo, via: 'boot', extra: [] });
      });

      then('it exits 0', () => {
        expect(run.status).toEqual(0);
      });

      then(
        'the check itself says naught (rhachet adds only its run banner)',
        () => {
          expect(run.stdout).toEqual('');
          expect(run.stderr).toEqual('');
        },
      );
    });

    when('[t1] a dispatcher puts an end-of-options mark (`--`) first', () => {
      const run = useBeforeAll(async () => {
        const repo = tempDirs.genOne({ slug: 'pioneer-peer-dashdash' });
        mkdirSync(join(repo, '.agent', 'repo=bhrain', 'role=navigator'), {
          recursive: true,
        });
        return runCheck({ cwd: repo, via: 'boot', extra: ['--'] });
      });

      then('the mark carries no value, so it is dropped, never refused', () => {
        expect(run.status).toEqual(0);
        expect(run.stdout).toEqual('');
        expect(run.stderr).toEqual('');
      });
    });

    when('[t2] the mark sits before a peer the check must still read', () => {
      const run = useBeforeAll(async () =>
        runCheck({
          cwd: tempDirs.genOne({ slug: 'pioneer-peer-dashdash-peer' }),
          via: 'direct',
          extra: ['--', '--peer', 'bhrain/achiever'],
        }),
      );

      then('the peer after the mark is read: the notice names it', () => {
        expect(run.status).toEqual(0);
        expect(run.stdout).toContain(
          '🟡 pioneer composes bhrain/achiever, which is not linked here',
        );
      });
    });
  });

  given('[case2a] a role with more than one peer', () => {
    when('[t0] two peers, both absent, at boot', () => {
      const run = useBeforeAll(async () =>
        runCheck({
          cwd: tempDirs.genOne({ slug: 'pioneer-peer-two' }),
          via: 'boot',
          extra: ['--peer', 'bhuild/dispatcher'],
        }),
      );

      then('one notice names both, and one link and enroll carry both', () => {
        expect(run.status).toEqual(0);
        expect(run.stdout).toContain(
          '🟡 pioneer composes bhrain/navigator and bhuild/dispatcher, which are not linked here',
        );
        expect(run.stdout).toContain('rhx init --roles +navigator,+dispatcher');
        expect(run.stdout).toContain(
          'rhx enroll claude --roles +pioneer,+navigator,+dispatcher',
        );
        expect(run.stdout).toContain(
          're-check: rhx pioneer.peer.check --peer bhrain/navigator --peer bhuild/dispatcher',
        );
        expect(run.stdout).toMatchSnapshot();
      });
    });

    when('[t1] a third peer is absent too', () => {
      const run = useBeforeAll(async () =>
        runCheck({
          cwd: tempDirs.genOne({ slug: 'pioneer-peer-three' }),
          via: 'boot',
          extra: ['--peer', 'bhuild/dispatcher', '--peer', 'bhrain/achiever'],
        }),
      );

      then('the headline names each peer once, in one form', () => {
        expect(run.status).toEqual(0);
        expect(run.stdout).toContain(
          '🟡 pioneer composes bhrain/navigator, bhuild/dispatcher and bhrain/achiever, which are not linked here',
        );
      });

      then('the three-peer notice reads as reviewed', () => {
        expect(run.stdout).toMatchSnapshot();
      });
    });

    when('[t2] one peer is linked and one is absent', () => {
      const run = useBeforeAll(async () => {
        const repo = tempDirs.genOne({ slug: 'pioneer-peer-mixed' });
        mkdirSync(join(repo, '.agent', 'repo=bhrain', 'role=navigator'), {
          recursive: true,
        });
        return runCheck({
          cwd: repo,
          via: 'boot',
          extra: ['--peer', 'bhuild/dispatcher'],
        });
      });

      then('the headline names only the absent peer', () => {
        expect(run.status).toEqual(0);
        expect(run.stdout).toContain(
          '🟡 pioneer composes bhuild/dispatcher, which is not linked here',
        );
        expect(run.stdout).not.toContain('composes bhrain/navigator');
      });

      then('the link names only the absent peer', () => {
        expect(run.stdout).toContain('rhx init --roles +dispatcher\n');
      });

      then('the enroll and the re-check carry every peer', () => {
        // the enroll holds three roles, so it is the set, never the pair
        expect(run.stdout).toContain('fix: link the peer, then enroll the set');
        expect(run.stdout).toContain(
          'rhx enroll claude --roles +pioneer,+navigator,+dispatcher',
        );
        expect(run.stdout).toContain(
          're-check: rhx pioneer.peer.check --peer bhrain/navigator --peer bhuild/dispatcher',
        );
      });

      then('the mixed notice reads as reviewed', () => {
        expect(run.stdout).toMatchSnapshot();
      });
    });
  });

  given(
    '[case3] a caller who passes an argument the check does not take',
    () => {
      when('[t0] the check runs with it', () => {
        const run = useBeforeAll(async () =>
          runCheck({
            cwd: tempDirs.genOne({ slug: 'pioneer-peer-unknown' }),
            via: 'boot',
            extra: ['--zzz-no-flag'],
          }),
        );

        then('it refuses with exit 2, never drops the token in silence', () => {
          expect(run.status).toEqual(2);
        });

        then(
          'the refusal names the token and the help that lists usage',
          () => {
            expect(run.stderr).toContain('✋ ConstraintError:');
            expect(run.stderr).toContain("'--zzz-no-flag'");
            expect(run.stderr).toContain('rhx pioneer.peer.check --help');
          },
        );

        then('the refusal reads as reviewed, and stdout stays empty', () => {
          expect(run.stdout).toEqual('');
          expect(run.stderr).toMatchSnapshot();
        });
      });
    },
  );

  given('[case3a] a caller who names a peer badly, or none', () => {
    const cases = [
      {
        description: 'a peer with no repo',
        extra: ['--peer', 'navigator'],
        stderr: "--peer takes <repo>/<role>, got 'navigator'",
      },
      {
        description: 'a default peer with no repo',
        extra: ['--peer-default', 'navigator'],
        stderr: "--peer-default takes <repo>/<role>, got 'navigator'",
      },
      {
        description:
          'no peer and no default peer (the shared check, wrapperless)',
        extra: [],
        stderr: 'pioneer.peer.check needs at least one --peer',
        via: 'shared' as const,
      },
    ];
    cases.map((thisCase, index) =>
      when(`[t${index}] the check runs with ${thisCase.description}`, () => {
        const run = useBeforeAll(async () =>
          runCheck({
            cwd: tempDirs.genOne({ slug: 'pioneer-peer-bad' }),
            via: thisCase.via ?? 'direct',
            extra: thisCase.extra,
          }),
        );

        then('it refuses with exit 2 and a qualified header', () => {
          expect(run.status).toEqual(2);
          expect(run.stderr).toContain('✋ ConstraintError:');
          expect(run.stderr).toContain(thisCase.stderr);
          expect(run.stdout).toEqual('');
        });

        then('the refusal reads as reviewed', () => {
          expect(run.stderr).toMatchSnapshot();
        });
      }),
    );
  });

  given('[case4] the pioneer role that wires the check onBoot', () => {
    when('[t0] its onBoot hook is read', () => {
      then(
        'the hook dispatches this very skill with its peers, so a rename of either goes red',
        () => {
          const commands = (ROLE_PIONEER.hooks?.onBrain?.onBoot ?? []).map(
            (hook) => hook.command,
          );
          expect(commands).toContain(
            './node_modules/.bin/rhachet run --repo bhuild --role pioneer --skill pioneer.peer.check --peer bhrain/navigator',
          );
          expect(existsSync(PATH_CHECK)).toEqual(true);
        },
      );

      then('the wrapper defaults to the same declared peers', () => {
        expect(getPeerDefaultsOfWrapper({ path: PATH_CHECK })).toEqual([
          ...PEERS_OF_PIONEER,
        ]);
      });
    });
  });

  given('[case5] a caller who asks for help', () => {
    when('[t0] the check runs with --help', () => {
      const run = useBeforeAll(async () =>
        runCheck({
          cwd: tempDirs.genOne({ slug: 'pioneer-peer-help' }),
          via: 'boot',
          extra: ['--help'],
        }),
      );

      then(
        'it exits 0 and states what it does, its usage, inputs, and an example',
        () => {
          expect(run.status).toEqual(0);
          expect(run.stdout).toContain('bhrain/navigator');
          expect(run.stdout).toContain('usage:');
          expect(run.stdout).toContain('inputs:');
          expect(run.stdout).toContain('example:');
        },
      );

      then('the help reads as reviewed', () => {
        expect(run.stdout).toContain('usage:   rhx pioneer.peer.check');
        expect(run.stdout).toMatchSnapshot();
      });
    });
  });

  given('[case6] a caller who passes a dispatch flag with no value', () => {
    when('[t0] the check runs with a bare --repo as its last token', () => {
      const run = useBeforeAll(async () =>
        runCheck({
          cwd: tempDirs.genOne({ slug: 'pioneer-peer-novalue' }),
          via: 'direct',
          extra: ['--repo'],
        }),
      );

      then(
        'it refuses with exit 2 and a qualified header, never a raw shift error',
        () => {
          expect(run.status).toEqual(2);
          expect(run.stderr).toContain(
            '✋ ConstraintError: --repo needs a value',
          );
          expect(run.stderr).not.toContain('shift count out of range');
          expect(run.stderr).toMatchSnapshot();
        },
      );
    });
  });

  given('[case6a] a caller who leaves off --for, or a flag value', () => {
    const cases = [
      {
        description: 'no --for at all (the shared check, wrapperless)',
        via: 'bare' as const,
        extra: ['--peer', 'bhrain/navigator'],
        stderr: '✋ ConstraintError: no --for given',
      },
      {
        description: 'a bare --for as its last token',
        via: 'bare' as const,
        extra: ['--for'],
        stderr: '✋ ConstraintError: --for needs a value',
      },
      {
        description: 'a bare --peer as its last token',
        via: 'direct' as const,
        extra: ['--peer'],
        stderr: '✋ ConstraintError: --peer needs a value',
      },
      {
        description: 'a bare --peer-default as its last token',
        via: 'direct' as const,
        extra: ['--peer-default'],
        stderr: '✋ ConstraintError: --peer-default needs a value',
      },
    ];
    cases.map((thisCase, index) =>
      when(`[t${index}] the check runs with ${thisCase.description}`, () => {
        const run = useBeforeAll(async () =>
          runCheck({
            cwd: tempDirs.genOne({ slug: 'pioneer-peer-novalue-flag' }),
            via: thisCase.via,
            extra: thisCase.extra,
          }),
        );

        then('it refuses with exit 2 and a qualified header', () => {
          expect(run.status).toEqual(2);
          expect(run.stderr).toContain(thisCase.stderr);
          expect(run.stderr).not.toContain('shift count out of range');
          expect(run.stdout).toEqual('');
        });

        then('the refusal reads as reviewed', () => {
          expect(run.stderr).toMatchSnapshot();
        });
      }),
    );
  });

  given('[case7] a human who runs the check by hand, with no args', () => {
    when(
      '[t0] `rhx pioneer.peer.check` runs bare, navigator not linked',
      () => {
        const run = useBeforeAll(async () =>
          runCheck({
            cwd: tempDirs.genOne({ slug: 'pioneer-peer-bare' }),
            via: 'direct',
            extra: [],
          }),
        );

        then('it checks the pioneer own peers, never refuses', () => {
          expect(run.status).toEqual(0);
          expect(run.stderr).toEqual('');
          expect(run.stdout).toContain('🟡 pioneer composes bhrain/navigator');
        });
      },
    );

    when('[t1] `rhx pioneer.peer.check` runs bare, navigator linked', () => {
      const run = useBeforeAll(async () => {
        const repo = tempDirs.genOne({ slug: 'pioneer-peer-bare-linked' });
        mkdirSync(join(repo, '.agent', 'repo=bhrain', 'role=navigator'), {
          recursive: true,
        });
        return runCheck({ cwd: repo, via: 'direct', extra: [] });
      });

      then('the check itself says naught', () => {
        expect(run.status).toEqual(0);
        expect(run.stdout).toEqual('');
        expect(run.stderr).toEqual('');
      });
    });
  });
});
