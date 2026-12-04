import * as fs from 'fs';
import { ConstraintError, MalfunctionError } from 'helpful-errors';
import * as path from 'path';
import { genTempDir, getError, given, then, useThen, when } from 'test-fns';

import { genSdkPhoneGrove } from './sdkPhoneGrove';

const GROVE = 'grove-sandpine-v20260901';
const TREE = 'svc-lessons.beav.feat-book-a-lesson';

/**
 * .what = a grove registry, a git root with one tree, and a stub ssh that runs the remote command
 * .why = the grove connection runs a remote shell; a stub ssh runs it here, so each far-side case
 *        (a link fault, an old package, a healthy inbox) is real shell, real node, no second machine
 */
const genGroveFixture = (input: {
  slug: string;
  ssh: 'run' | 'fail-255';
  packageOfTree: 'absent' | 'old' | 'healthy';
}) => {
  const forestDir = genTempDir({ slug: `${input.slug}-forest` });
  fs.mkdirSync(path.join(forestDir, 'groves'), { recursive: true });
  fs.writeFileSync(
    path.join(forestDir, 'groves', `${GROVE}.json`),
    JSON.stringify({ name: GROVE, sshAlias: 'alias-sandpine' }),
  );

  // the tree, found where the crew verbs put trees
  const gitRoot = genTempDir({ slug: `${input.slug}-git-root` });
  const treeDir = path.join(gitRoot, 'sandpine', '_worktrees', TREE);
  fs.mkdirSync(path.join(treeDir, '.git'), { recursive: true });

  // the tree's installed rhachet-roles-bhuild: old = 0.24.0, before the phone; healthy = a stub inbox
  const pkgDir = path.join(treeDir, 'node_modules', 'rhachet-roles-bhuild');
  if (input.packageOfTree === 'old') {
    fs.mkdirSync(pkgDir, { recursive: true });
    fs.writeFileSync(
      path.join(pkgDir, 'package.json'),
      JSON.stringify({
        name: 'rhachet-roles-bhuild',
        version: '0.24.0',
        exports: { '.': './index.js', './package.json': './package.json' },
      }),
    );
    fs.writeFileSync(path.join(pkgDir, 'index.js'), 'module.exports = {};\n');
  }
  if (input.packageOfTree === 'healthy') {
    fs.mkdirSync(pkgDir, { recursive: true });
    fs.writeFileSync(
      path.join(pkgDir, 'package.json'),
      JSON.stringify({
        name: 'rhachet-roles-bhuild',
        version: '0.27.0',
        exports: { './cli': './cli.js', './package.json': './package.json' },
      }),
    );
    fs.writeFileSync(
      path.join(pkgDir, 'cli.js'),
      "exports.cli = { phoneInbox: () => console.log(JSON.stringify({ outcome: 'QUEUED' })) };\n",
    );
  }

  // the stub ssh: run the remote command on this git root, or fail as ssh itself does
  const binDir = genTempDir({ slug: `${input.slug}-bin` });
  const sshBin = path.join(binDir, 'ssh');
  fs.writeFileSync(
    sshBin,
    input.ssh === 'fail-255'
      ? [
          '#!/usr/bin/env bash',
          `echo "ssh: connect to host ${GROVE} port 22: Connection timed out" >&2`,
          'exit 255',
          '',
        ].join('\n')
      : [
          '#!/usr/bin/env bash',
          `printf '%s\\n' "$@" > '${path.join(binDir, 'args.log')}'`,
          'while [ "$1" = "-o" ]; do shift 2; done',
          'shift',
          `export PHONE_GIT_ROOT='${gitRoot}'`,
          `export PHONE_SPOOL_DIR='${path.join(binDir, 'spool')}'`,
          'exec bash -c "$1"',
          '',
        ].join('\n'),
  );
  fs.chmodSync(sshBin, 0o755);
  return Object.assign(genSdkPhoneGrove({ sshBin, forestDir }), {
    getArgs: () =>
      fs.readFileSync(path.join(binDir, 'args.log'), 'utf8').split('\n'),
    spoolDir: path.join(binDir, 'spool'),
  });
};

const callPut = (sdk: ReturnType<typeof genSdkPhoneGrove>) =>
  sdk.call({
    grove: GROVE,
    tree: TREE,
    verb: 'put',
    payload: { kind: 'text' },
  });

describe('sdkPhoneGrove', () => {
  given('[case1] ssh itself fails to reach the grove (exit 255)', () => {
    when('[t0] a put is called', () => {
      const result = useThen('it throws a malfunction', async () => ({
        error: await getError(
          callPut(
            genGroveFixture({
              slug: 'sdk-grove-c1',
              ssh: 'fail-255',
              packageOfTree: 'absent',
            }),
          ),
        ),
      }));

      // the headline is the first line: all a sender's reason keeps. the context json below it never reaches them
      const asHeadline = (error: Error) => error.message.split('\n')[0] ?? '';

      then('the headline keeps the last line ssh wrote', () => {
        expect(result.error).toBeInstanceOf(MalfunctionError);
        expect(asHeadline(result.error)).toContain(
          `ssh: connect to host ${GROVE} port 22: Connection timed out`,
        );
      });

      then(
        'the headline names the tailnet cure, and the pull for a grove that takes no ssh',
        () => {
          expect(asHeadline(result.error)).toContain(`tailscale ping ${GROVE}`);
          expect(asHeadline(result.error)).toContain(
            'a grove that takes no ssh is reached by its own pull instead',
          );
        },
      );
    });
  });

  given(
    '[case2] the far tree installs a rhachet-roles-bhuild with no phone inbox',
    () => {
      when('[t0] a put is called', () => {
        const result = useThen('it throws a constraint', async () => ({
          error: await getError(
            callPut(
              genGroveFixture({
                slug: 'sdk-grove-c2',
                ssh: 'run',
                packageOfTree: 'old',
              }),
            ),
          ),
        }));

        then(
          'the refusal names the tree, the grove, the version, and the upgrade',
          () => {
            expect(result.error).toBeInstanceOf(ConstraintError);
            expect(result.error.message).toContain(
              `${TREE} on ${GROVE} has no phone inbox (rhachet-roles-bhuild 0.24.0)`,
            );
            expect(result.error.message).toContain(
              'rhx set.package.upgrade rhachet-roles-bhuild',
            );
          },
        );
      });
    },
  );

  given('[case3] the far tree has a phone inbox', () => {
    when('[t0] a put is called', () => {
      const result = useThen('it answers', async () => {
        const sdk = genGroveFixture({
          slug: 'sdk-grove-c3',
          ssh: 'run',
          packageOfTree: 'healthy',
        });
        return { answer: await callPut(sdk), args: sdk.getArgs() };
      });

      then('the answer is the inbox json', () => {
        expect(result.answer).toEqual({ outcome: 'QUEUED' });
      });

      then('the put shares one connection per grove, as a pull does', () => {
        expect(result.args).toContain('BatchMode=yes');
        expect(result.args).toContain('ControlMaster=auto');
        expect(result.args).toContain('ControlPersist=60s');
      });
    });
  });

  given(
    '[case4] a laptop pulls a grove with naught spooled for it (F03, E12)',
    () => {
      when('[t0] a pull is called', () => {
        const result = useThen('it answers with no lines', async () => {
          const sdk = genGroveFixture({
            slug: 'sdk-grove-c4',
            ssh: 'run',
            packageOfTree: 'absent',
          });
          const pulled = await sdk.pull({
            grove: GROVE,
            puller: 'pop-os',
            tree: TREE,
            acks: [],
          });
          return {
            pulled,
            args: sdk.getArgs(),
            isPullerMarked: fs.existsSync(
              path.join(sdk.spoolDir, 'grove=pop-os', '.puller'),
            ),
          };
        });

        then(
          'no lines come back, and no package on the grove was needed',
          () => {
            expect(result.pulled).toEqual({ lines: [] });
          },
        );

        then('the grove now knows pop-os pulls from it', () => {
          expect(result.isPullerMarked).toBe(true);
        });

        then('the ssh shares one connection per grove, kept a minute', () => {
          expect(result.args).toContain('BatchMode=yes');
          expect(result.args).toContain('ConnectTimeout=10');
          expect(result.args).toContain('ControlMaster=auto');
          expect(result.args).toContain('ControlPersist=60s');
        });
      });
    },
  );

  given('[case5] a pull meets ssh that can not reach the grove', () => {
    when('[t0] a pull is called', () => {
      const result = useThen('it throws a malfunction', async () => ({
        error: await getError(
          genGroveFixture({
            slug: 'sdk-grove-c5',
            ssh: 'fail-255',
            packageOfTree: 'absent',
          }).pull({ grove: GROVE, puller: 'pop-os', tree: TREE, acks: [] }),
        ),
      }));

      then('the headline keeps the ssh line and names the tailnet cure', () => {
        expect(result.error).toBeInstanceOf(MalfunctionError);
        const headline = result.error.message.split('\n')[0] ?? '';
        expect(headline).toContain('Connection timed out');
        expect(headline).toContain(`tailscale ping ${GROVE}`);
      });

      then(
        'the headline never offers the pull as a cure, since a pull is that road',
        () => {
          const headline = result.error.message.split('\n')[0] ?? '';
          expect(headline).not.toContain('reached by its own pull');
        },
      );
    });
  });
});
