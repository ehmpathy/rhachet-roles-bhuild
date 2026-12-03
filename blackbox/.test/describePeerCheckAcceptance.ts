import { execSync, spawnSync } from 'child_process';
import fs from 'fs';
import { MalfunctionError } from 'helpful-errors';
import path from 'path';
import { given, then, useBeforeAll, when } from 'test-fns';

import {
  genConsumerRepo,
  getRepoClaudeHooksOfEvent as getHooksOfEvent,
  runRolesInit,
  setFileInRepo,
} from './infra';

/**
 * .what = run one rhachet command in a consumer repo, as a consumer would
 * .why  = the role under test is not in the shared consumer template, so each
 *         scene links it itself; the template stays as every other suite expects
 */
const runCommandInRepo = (input: { repoDir: string; command: string }): void => {
  execSync(input.command, {
    cwd: input.repoDir,
    timeout: 120000,
    stdio: ['pipe', 'pipe', 'pipe'],
  });
};

/**
 * .what = the streams of one spawn; a spawn killed before it exited halts the case loud
 * .why  = a killed spawn has no status, and a bare `null` would read as a defect of the
 *         check on an unrelated assertion rather than as the harness timeout it is
 * .note = `runCommandInRepo` needs no guard: execSync throws on its own timeout
 */
const asRunOfSpawn = (input: {
  result: ReturnType<typeof spawnSync>;
  what: string;
}): { exitCode: number; stdout: string; stderr: string } => {
  if (input.result.status === null)
    throw new MalfunctionError(`${input.what} was killed before it exited`, {
      signal: input.result.signal,
      stderr: input.result.stderr?.toString() ?? '',
      hint: 'the run passed its 120s timeout; read the stderr above for where it stalled',
    });
  return {
    exitCode: input.result.status,
    stdout: input.result.stdout?.toString() ?? '',
    stderr: input.result.stderr?.toString() ?? '',
  };
};

/**
 * .what = the command of the re-check line in a peer-check notice, or null if it holds none
 */
const asRecheckOfNotice = (input: { notice: string }): string | null =>
  input.notice.match(/re-check: (.*)$/m)?.[1] ?? null;

/**
 * .what = run a role's peer-check hook exactly as init bound it
 * .why  = the boot runs the command string in the settings file; a hand-built
 *         dispatch would prove a command the boot never runs
 */
const runBoundHook = (input: {
  repoDir: string;
  role: string;
}): { exitCode: number; stdout: string } => {
  const hook = getHooksOfEvent({
    repoDir: input.repoDir,
    event: 'SessionStart',
  }).find((one) => one.command.includes(`${input.role}.peer.check`));
  if (!hook)
    throw new MalfunctionError(`${input.role} onBoot hook not bound by init`, {
      role: input.role,
      hint: `check the role's boot.yml hooks and that roles init bound them into .claude/`,
    });
  const run = asRunOfSpawn({
    result: spawnSync('bash', ['-c', hook.command], {
      cwd: input.repoDir,
      timeout: 120000,
    }),
    what: `the ${input.role} onBoot hook`,
  });
  return { exitCode: run.exitCode, stdout: run.stdout };
};

/**
 * .what = run a command the notice printed, as a human who pastes it would
 * .why  = the notice is a copy-paste block; only a run proves a pasted line works.
 *         the consumer's own `node_modules/.bin` leads PATH, as in its shell
 */
const runPrintedCommand = (input: {
  repoDir: string;
  command: string;
}): { exitCode: number; stdout: string; stderr: string } =>
  asRunOfSpawn({
    result: spawnSync('bash', ['-c', input.command], {
      cwd: input.repoDir,
      timeout: 120000,
      env: {
        ...process.env,
        PATH: `${path.join(input.repoDir, 'node_modules', '.bin')}:${process.env.PATH}`,
      },
    }),
    what: `the printed command \`${input.command}\``,
  });

/**
 * .what = a text with its ansi color escapes removed
 * .why  = a terminal paints the escapes; a snapshot would show them as noise
 */
const asTextWithoutAnsi = (input: { text: string }): string =>
  // biome-ignore lint/suspicious/noControlCharactersInRegex: the escape is the match
  input.text.replace(/\u001b\[[0-9;]*m/g, '');

/**
 * .what = the re-check line of the notice the bound hook prints
 * .why  = the test pastes the line the consumer reads, never a copy typed here
 */
const getOneRecheckFromNotice = (input: {
  repoDir: string;
  role: string;
}): string => {
  const recheck = asRecheckOfNotice({ notice: runBoundHook(input).stdout });
  if (!recheck)
    throw new MalfunctionError(`no re-check line in the ${input.role} notice`, {
      role: input.role,
      hint: `the peer-check notice must name its re-check command; read the notice the hook printed`,
    });
  return recheck;
};

/**
 * .what = declares the consumer-path acceptance of one role's peer check
 * .why  = the clamps in src/ read the hook declaration and run the check by
 *         path. only a consumer repo proves that init binds the hook, that the
 *         bound command reaches the shared check through the linked skills dir,
 *         and that the fix the notice prints links the peer and silences it.
 *         each role that declares a peer calls this once, with its own peer
 */
export const describePeerCheckAcceptance = (input: {
  role: string;
  peer: { repo: string; role: string };
}): void => {
  const { role, peer } = input;
  const peerRef = `${peer.repo}/${peer.role}`;

  describe(`${role} role.init acceptance (as consumer)`, () => {
    given(`[case1] a consumer repo with the ${role} linked, ${peer.role} not`, () => {
      const scene = useBeforeAll(async () => {
        const { repoDir } = genConsumerRepo({
          prefix: `roles-init-${role}-test`,
          withClaudeDir: true,
        });
        runCommandInRepo({
          repoDir,
          command: `npx rhachet roles link --repo bhuild --role ${role}`,
        });
        return { repoDir };
      });

      when(`[t0] roles init --role ${role} is executed`, () => {
        const result = useBeforeAll(async () =>
          runRolesInit({ repo: 'bhuild', role, repoDir: scene.repoDir }),
        );

        then('exits with code 0', () => {
          expect(result.exitCode).toBe(0);
        });

        then('binds the peer check, with its peer, to the session start', () => {
          const hook = getHooksOfEvent({
            repoDir: scene.repoDir,
            event: 'SessionStart',
          }).find((one) => one.command.includes(`${role}.peer.check`));
          expect(hook?.command).toContain(
            `rhachet run --repo bhuild --role ${role} --skill ${role}.peer.check --peer ${peerRef}`,
          );
          expect(hook?.author).toEqual(`repo=bhuild/role=${role}`);
        });
      });

      when('[t1] the bound hook runs, as the boot does', () => {
        const result = useBeforeAll(async () =>
          runBoundHook({ repoDir: scene.repoDir, role }),
        );

        then('it exits 0, so the boot is never halted', () => {
          expect(result.exitCode).toBe(0);
        });

        then('it names the absent peer and the link that fixes it', () => {
          expect(result.stdout).toContain(
            `🟡 ${role} composes ${peer.repo}/${peer.role}`,
          );
          expect(result.stdout).toContain(`rhx init --roles +${peer.role}`);
          expect(result.stdout).toContain(
            `rhx enroll claude --roles +${role},+${peer.role}`,
          );
        });

        then(
          `it names the install: ${peer.repo} sits in node_modules here, but package.json does not declare it`,
          () => {
            // `rhx init --roles` finds a role only in a declared dep, so a hoisted
            // copy is no install; the notice must name the install first
            expect(result.stdout).toContain(` -D rhachet-roles-${peer.repo}`);
          },
        );

        then('the consumer sees it as reviewed', () => {
          // no temp path reaches this output, so it snaps unmasked
          expect(result.stdout).toMatchSnapshot();
        });
      });

      when('[t2] the re-check line the notice printed is pasted', () => {
        const result = useBeforeAll(async () => {
          const recheck = getOneRecheckFromNotice({
            repoDir: scene.repoDir,
            role,
          });
          return {
            recheck,
            ...runPrintedCommand({ repoDir: scene.repoDir, command: recheck }),
          };
        });

        then('the line is the hand form of the hook, with its peer', () => {
          expect(result.recheck).toEqual(
            `rhx ${role}.peer.check --peer ${peerRef}`,
          );
        });

        then('it runs, exits 0, and prints the same notice', () => {
          expect(result.exitCode).toBe(0);
          expect(result.stdout).toContain(`🟡 ${role} composes ${peerRef}`);
        });

        then('the pasted re-check reads as reviewed', () => {
          expect(result.stdout).toMatchSnapshot();
        });
      });

      when('[t3] a human types the peer bare, with no repo, by hand', () => {
        const result = useBeforeAll(async () =>
          runPrintedCommand({
            repoDir: scene.repoDir,
            command: `rhx ${role}.peer.check --peer ${peer.role}`,
          }),
        );

        then('the real dispatcher carries the refusal: exit 2', () => {
          expect(result.exitCode).toBe(2);
        });

        then('the refusal names the shape it takes and the token it got', () => {
          expect(result.stderr).toContain(
            `✋ ConstraintError: --peer takes <repo>/<role>, got '${peer.role}'`,
          );
          expect(result.stdout).not.toContain(`${role} composes`);
          // the dispatcher colors its stderr; the snap holds the words alone
          expect(asTextWithoutAnsi({ text: result.stderr })).toMatchSnapshot();
        });
      });

      when('[t4] a human asks for help, by hand', () => {
        const result = useBeforeAll(async () =>
          runPrintedCommand({
            repoDir: scene.repoDir,
            command: `rhx ${role}.peer.check --help`,
          }),
        );

        then('the real dispatcher carries the help: exit 0, usage + inputs', () => {
          expect(result.exitCode).toBe(0);
          expect(result.stdout).toContain(`usage:   rhx ${role}.peer.check`);
          expect(result.stdout).toContain('inputs:');
          expect(asTextWithoutAnsi({ text: result.stdout })).toMatchSnapshot();
        });

        then(`the help names the ${role}'s own peer as its default`, () => {
          expect(result.stdout).toContain(
            `default: the role's own declared peers (${peerRef})`,
          );
        });
      });
    });

    given('[case2] a consumer who runs the link the notice prints', () => {
      const scene = useBeforeAll(async () => {
        const { repoDir } = genConsumerRepo({
          prefix: `roles-init-${role}-linked-test`,
          withClaudeDir: true,
        });
        runCommandInRepo({
          repoDir,
          command: `npx rhachet roles link --repo bhuild --role ${role}`,
        });
        const init = runRolesInit({ repo: 'bhuild', role, repoDir });
        if (init.exitCode !== 0)
          throw new MalfunctionError(`roles init --role ${role} failed`, {
            role,
            exitCode: init.exitCode,
            stderr: init.stderr,
            hint: 'the consumer repo must link the role first',
          });

        // run the printed install's effect: declare the role packages, as
        // `<pm> add -D rhachet-roles-<repo>` would, with no network fetch (the
        // packages already sit in the linked node_modules). `rhx init --roles`
        // finds a role only in a declared rhachet-roles-* dep, which is why the
        // case1 notice names the install
        const pathPackage = path.join(repoDir, 'package.json');
        const pkg = JSON.parse(fs.readFileSync(pathPackage, 'utf-8'));
        setFileInRepo({
          repoDir,
          path: 'package.json',
          content: JSON.stringify(
            {
              ...pkg,
              dependencies: {
                ...pkg.dependencies,
                [`rhachet-roles-${peer.repo}`]: '*',
                'rhachet-roles-bhuild': '*',
              },
            },
            null,
            2,
          ),
        });
        runCommandInRepo({
          repoDir,
          command: `npx rhachet init --roles +${peer.role}`,
        });
        return { repoDir };
      });

      when('[t0] the bound hook runs again', () => {
        const result = useBeforeAll(async () =>
          runBoundHook({ repoDir: scene.repoDir, role }),
        );

        then(`the link landed: ${peer.role} sits beside the ${role}`, () => {
          expect(
            fs.existsSync(
              path.join(
                scene.repoDir,
                '.agent',
                `repo=${peer.repo}`,
                `role=${peer.role}`,
              ),
            ),
          ).toBe(true);
        });

        then('the notice is gone — the printed fix fixed it', () => {
          expect(result.exitCode).toBe(0);
          expect(result.stdout).not.toContain(`${role} composes`);
          expect(result.stdout).not.toContain('rhx init --roles');
        });

        then('the consumer sees only the dispatch banner, as reviewed', () => {
          // rhachet prints its own dispatch banner; the check itself adds naught
          expect(result.stdout).toMatchSnapshot();
        });
      });

      when('[t1] the re-check the notice printed is run by hand', () => {
        const result = useBeforeAll(async () =>
          runPrintedCommand({
            repoDir: scene.repoDir,
            command: `rhx ${role}.peer.check --peer ${peerRef}`,
          }),
        );

        then('it runs, exits 0, and says naught: the peer is linked', () => {
          expect(result.exitCode).toBe(0);
          expect(result.stdout).toContain(`skill=${role}.peer.check`);
          expect(result.stdout).not.toContain(`${role} composes`);
        });

        then('the linked re-check reads as reviewed: the banner alone', () => {
          expect(result.stdout).toMatchSnapshot();
        });
      });
    });
  });
};
