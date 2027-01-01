import * as fs from 'fs';
import { ConstraintError, MalfunctionError } from 'helpful-errors';
import * as path from 'path';
import { genTempDir, getError, given, then, useThen, when } from 'test-fns';

import { daoPhoneSpool } from '@src/access/daos/daoPhoneSpool';
import { PhoneTextRecord } from '@src/domain.objects/phone/PhoneTextRecord';

import { genSdkPhoneGrove, type PhoneTetherLine } from './sdkPhoneGrove';

const GROVE = 'grove-sandpine-v20260901';
const TREE = 'svc-lessons.beav.feat-book-a-lesson';
const UUID_KEPT = '7f3e9a02-41c6-4b0e-9d2a-0c5e8f1a3b77';
const UUID_REFUSED = '1a2b3c4d-5e6f-4a1b-8c2d-3e4f5a6b7c8d';

/**
 * .what = a text a crew on the grove spooled for the laptop director
 */
const genRecord = (input: { uuid: string }) =>
  new PhoneTextRecord({
    uuid: input.uuid,
    way: 'in',
    group: null,
    re: null,
    from: `phone://grove=${GROVE}/tree=${TREE}/clone=mechanic`,
    to: 'phone://grove=pop-os/tree=notebook/clone=director',
    what: 'pr is green',
    status: 'QUEUED',
    reason: null,
  });

/**
 * .what = waits until a check passes, or fails loud after a bound
 */
const waitUntil = async (
  check: () => boolean,
  boundMs = 10_000,
): Promise<void> => {
  const until = Date.now() + boundMs;
  while (!check()) {
    if (Date.now() > until)
      throw new MalfunctionError('the check did not pass in time', {
        boundMs,
        hint: 'read the stub ssh log under the scene temp dir for the call that stalled; on a loaded grove, widen boundMs',
      });
    await new Promise((done) => setTimeout(done, 25));
  }
};

/**
 * .what = a grove registry, a git root with one tree, and a stub ssh that runs the remote command
 * .why = the grove connection runs a remote shell; a stub ssh runs it here, so each far-side case
 *        (a link fault, an old package, a healthy inbox) is real shell, real node, no second grove
 */
const genGroveFixture = (input: {
  slug: string;
  ssh: 'run' | 'fail-255' | { said: string };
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
    input.ssh !== 'run'
      ? [
          '#!/usr/bin/env bash',
          `echo ${JSON.stringify(
            input.ssh === 'fail-255'
              ? `ssh: connect to host ${GROVE} port 22: Connection timed out`
              : input.ssh.said,
          )} >&2`,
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
        'the headline names the tailnet cure, and the exchange for a laptop that takes no ssh',
        () => {
          expect(asHeadline(result.error)).toContain(`tailscale ping ${GROVE}`);
          expect(asHeadline(result.error)).toContain(
            'a laptop that takes no ssh reaches this grove by its own exchange instead',
          );
        },
      );
    });
  });

  given('[case1b] ssh fails where the grove answered (exit 255)', () => {
    const CASES = [
      {
        cause: 'our key is refused',
        said: `alias-${GROVE}: Permission denied (publickey).`,
        cure: `${GROVE} answered and refused our key; the tailnet works, so the key is the cause: rhx git.grove.wake ${GROVE}`,
      },
      {
        cause: 'the host key changed',
        said: 'Host key verification failed.',
        cure: `${GROVE} answered with a host key this laptop does not trust; to see the fix: rhx git.grove.wake ${GROVE}`,
      },
      {
        cause: 'sshd refused the connect',
        said: `ssh: connect to host ${GROVE} port 22: Connection refused`,
        cure: `${GROVE} answered and refused the connect; is sshd up there? rhx git.grove.wake ${GROVE}`,
      },
    ];
    CASES.forEach((thisCase, index) =>
      when(`[t${index}] a put is called, and ${thisCase.cause}`, () => {
        const result = useThen('it throws a malfunction', async () => ({
          error: await getError(
            callPut(
              genGroveFixture({
                slug: `sdk-grove-c1b-t${index}`,
                ssh: { said: thisCase.said },
                packageOfTree: 'absent',
              }),
            ),
          ),
        }));

        then(
          'the headline names the cure of that cause, never the tailnet check',
          () => {
            const headline = result.error.message.split('\n')[0] ?? '';
            expect(headline).toEqual(
              `💥 MalfunctionError: ${thisCase.said}; ${thisCase.cure}`,
            );
            expect(headline).not.toContain('tailscale');
          },
        );
      }),
    );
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

      then('the put shares one connection per grove, kept a minute', () => {
        expect(result.args).toContain('BatchMode=yes');
        expect(result.args).toContain('ControlMaster=auto');
        expect(result.args).toContain('ControlPersist=60s');
      });
    });
  });

  given(
    '[case6] a tether runs the reader this laptop ships, on the grove spool (F21)',
    () => {
      when('[t0] two entries land, one is kept and one refused', () => {
        const result = useThen('both answers reach the grove', async () => {
          const fixture = genGroveFixture({
            slug: 'sdk-grove-c6',
            ssh: 'run',
            packageOfTree: 'absent',
          });
          const dirTree = path.join(
            fixture.spoolDir,
            'grove=pop-os',
            `tree=${TREE}`,
          );
          for (const uuid of [UUID_KEPT, UUID_REFUSED])
            await daoPhoneSpool.gen({
              spoolDir: fixture.spoolDir,
              grove: 'pop-os',
              tree: TREE,
              record: genRecord({ uuid }),
            });
          const lines: PhoneTetherLine[] = [];
          const tether = await fixture.tether({
            grove: GROVE,
            laptop: 'pop-os',
            heartbeatMs: 60_000,
            scanMs: 50,
            onLine: (line) => lines.push(line),
          });
          await waitUntil(
            () => lines.filter((line) => line.kind === 'entry').length === 2,
          );
          tether.ack({
            tree: TREE,
            uuid: UUID_KEPT,
            answer: 'kept',
            reason: null,
          });
          tether.ack({
            tree: TREE,
            uuid: UUID_REFUSED,
            answer: 'refused',
            reason: 'no clone answers\tto @:ghost',
          });
          await waitUntil(() =>
            [UUID_KEPT, UUID_REFUSED].every((uuid) =>
              fs.existsSync(path.join(dirTree, `${uuid}.receipt.json`)),
            ),
          );
          tether.close();
          const exit = await tether.exited;
          return {
            lines,
            exit,
            args: fixture.getArgs(),
            names: fs.readdirSync(dirTree),
            receiptRefused: JSON.parse(
              fs.readFileSync(
                path.join(dirTree, `${UUID_REFUSED}.receipt.json`),
                'utf8',
              ),
            ),
          };
        });

        then('the reader says it is alive before it offers aught', () => {
          expect(result.lines[0]).toEqual({ kind: 'heartbeat' });
        });

        then(
          'each entry comes down whole, and parses as the grove wrote it',
          () => {
            const entries = result.lines.filter(
              (line): line is Extract<PhoneTetherLine, { kind: 'entry' }> =>
                line.kind === 'entry',
            );
            expect(Array.from(entries, (line) => line.uuid).sort()).toEqual(
              [UUID_KEPT, UUID_REFUSED].sort(),
            );
            for (const line of entries)
              expect(
                daoPhoneSpool.asRecordOfEntry({ json: line.json }).record,
              ).not.toBeNull();
          },
        );

        then(
          'each answer leaves a receipt and removes its entry (i014)',
          () => {
            expect(result.names.sort()).toEqual(
              [
                `${UUID_KEPT}.receipt.json`,
                `${UUID_REFUSED}.receipt.json`,
              ].sort(),
            );
          },
        );

        then('a reason keeps its words, with no tab to split the line', () => {
          expect(result.receiptRefused.receipt).toMatchObject({
            takenBy: 'pop-os',
            answer: 'REFUSED',
            reason: 'no clone answers to @:ghost',
          });
        });

        then('the tether rides its own connection, kept alive', () => {
          expect(result.args).toContain('ControlMaster=no');
          expect(result.args).toContain('ControlPath=none');
          expect(result.args).toContain('ServerAliveInterval=15');
        });
      });
    },
  );

  given('[case7] a tether meets ssh that can not reach the grove', () => {
    when('[t0] the tether is opened', () => {
      const result = useThen('it ends at once, with its cause', async () => {
        const lines: PhoneTetherLine[] = [];
        const tether = await genGroveFixture({
          slug: 'sdk-grove-c7',
          ssh: 'fail-255',
          packageOfTree: 'absent',
        }).tether({
          grove: GROVE,
          laptop: 'pop-os',
          heartbeatMs: 60_000,
          scanMs: 50,
          onLine: (line) => lines.push(line),
        });
        return { lines, exit: await tether.exited };
      });

      then('no line came down', () => {
        expect(result.lines).toEqual([]);
      });

      then('the exit keeps the ssh line and names the tailnet cure', () => {
        expect(result.exit.exitCode).toEqual(255);
        expect(result.exit.headline).toContain('Connection timed out');
        expect(result.exit.headline).toContain('tailscale');
        expect(result.exit.headline).toContain(GROVE);
      });

      then(
        'the exit never offers the exchange as a cure, since a tether is that road',
        () => {
          expect(result.exit.headline).not.toContain('by its own exchange');
        },
      );
    });
  });
});
