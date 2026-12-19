import { spawnSync } from 'child_process';
import fs from 'fs';
import { MalfunctionError } from 'helpful-errors';
import path from 'path';
import { given, then, useBeforeAll, when } from 'test-fns';

import {
  genConsumerRepo,
  getRepoClaudeHooks,
  getRepoClaudeSettings,
  REPO_CLAUDE_SETTINGS_PATH,
  runRolesInit,
  setFileInRepo,
} from '../.test/infra';

const AUTHOR_BEHAVER = 'repo=bhuild/role=behaver';

/**
 * .what = the role hooks under one claude event, from the manifest and the settings
 * .why  = each assertion asks about the hooks a role bound, not where rhachet keeps them
 */
const getHooksOfEvent = (input: { repoDir: string; event: string }) =>
  getRepoClaudeHooks({ repoDir: input.repoDir }).filter(
    (hook) => hook.event === input.event,
  );

/**
 * .what = the hooks one role bound, each with the brain event rhachet bound it to
 * .why  = the role declares its hook by the rhachet generic event (onBoot); the brain event it
 *         lands under is rhachet's to choose, so a test reads it from the bind, never spells it
 */
const getHooksOfRole = (input: { repoDir: string; author: string }) =>
  getRepoClaudeHooks({ repoDir: input.repoDir }).filter(
    (hook) => hook.author === input.author,
  );

describe('behaver role.init acceptance (as consumer)', () => {
  given('[case1] fresh consumer repo without behaver initialization', () => {
    when('[t0] roles init --role behaver is executed', () => {
      const scene = useBeforeAll(async () =>
        genConsumerRepo({
          prefix: 'roles-init-behaver-test',
          withClaudeDir: true,
        }),
      );

      const result = useBeforeAll(async () =>
        runRolesInit({
          repo: 'bhuild',
          role: 'behaver',
          repoDir: scene.repoDir,
        }),
      );

      then('exits with code 0', () => {
        expect(result.exitCode).toBe(0);
      });

      then('binds the boot hook for the repo, under the behaver author', () => {
        // rhachet (>= 1.54) binds each role hook as an entry of the repo's dispatch manifest,
        // never the .claude/settings.json that links to the host's own
        const hooks = getHooksOfRole({
          repoDir: scene.repoDir,
          author: AUTHOR_BEHAVER,
        });
        expect(
          hooks.some((hook) =>
            hook.command.includes('sessionstart.boot-behavior'),
          ),
        ).toBe(true);
      });

      then('the repo-level settings run the dispatcher that reads that bind', () => {
        // the settings carry one dispatcher per event; it runs each manifest entry, so a
        // bind that never reached the settings this way would never run at its event
        const [bootHook] = getHooksOfRole({
          repoDir: scene.repoDir,
          author: AUTHOR_BEHAVER,
        });
        const dispatchers = (
          getRepoClaudeSettings({ repoDir: scene.repoDir }).hooks?.[
            bootHook?.event ?? ''
          ] ?? []
        )
          .flatMap((matcher) => matcher.hooks ?? [])
          .filter((hook) => hook.author === 'rhachet/hooks.dispatch');
        expect(dispatchers).toHaveLength(1);
      });

      then('hook command uses rhachet run --init pattern', () => {
        const bootHook = getHooksOfRole({
          repoDir: scene.repoDir,
          author: AUTHOR_BEHAVER,
        }).find((hook) => hook.command.includes('boot-behavior'));

        expect(bootHook?.command).toContain('rhachet');
        expect(bootHook?.command).toContain('run');
        expect(bootHook?.command).toContain('--init');
      });

      then('hook has correct author tag', () => {
        const bootHook = getHooksOfEvent({
          repoDir: scene.repoDir,
          event: 'SessionStart',
        }).find((hook) => hook.author === 'repo=bhuild/role=behaver');

        expect(bootHook).toBeDefined();
      });
    });

    when('[t1] roles init --role behaver is executed twice', () => {
      const scene = useBeforeAll(async () =>
        genConsumerRepo({
          prefix: 'roles-init-behaver-idempotent-test',
          withClaudeDir: true,
        }),
      );

      then('is idempotent - second run also succeeds', () => {
        // first run
        const firstResult = runRolesInit({
          repo: 'bhuild',
          role: 'behaver',
          repoDir: scene.repoDir,
        });
        expect(firstResult.exitCode).toBe(0);

        // second run should also succeed (idempotent)
        const secondResult = runRolesInit({
          repo: 'bhuild',
          role: 'behaver',
          repoDir: scene.repoDir,
        });
        expect(secondResult.exitCode).toBe(0);
      });
    });
  });

  given(
    '[case3] a consumer repo after roles init --role behaver, on branch main (S1: every session start)',
    () => {
      const scene = useBeforeAll(async () => {
        const { repoDir } = genConsumerRepo({
          prefix: 'roles-init-behaver-boot-walk',
          withClaudeDir: true,
          branchName: 'main',
        });
        const init = runRolesInit({
          repo: 'bhuild',
          role: 'behaver',
          repoDir,
        });
        if (init.exitCode !== 0)
          throw new MalfunctionError('roles init --role behaver failed', {
            init,
          });
        return { repoDir };
      });

      // run the bound onBoot command as the brain runs it: from the bind, in the repo, payload on stdin
      const runBootHook = () => {
        const bootHook = getHooksOfRole({
          repoDir: scene.repoDir,
          author: AUTHOR_BEHAVER,
        }).find((hook) => hook.command.includes('boot-behavior'));
        if (!bootHook)
          throw new MalfunctionError('behaver onBoot bind absent', {
            repoDir: scene.repoDir,
          });
        const run = spawnSync(bootHook.command, {
          cwd: scene.repoDir,
          input: JSON.stringify({
            session_id: 's1',
            hook_event_name: bootHook.event, // the event the bind names, as the brain would send it
            source: 'startup',
          }),
          shell: true,
          encoding: 'utf-8',
        });
        return {
          exitCode: run.status,
          stdout: run.stdout ?? '',
          stderr: run.stderr ?? '',
        };
      };

      when('[t0] the bound boot hook runs, with no route bound', () => {
        const result = useBeforeAll(async () => runBootHook());

        then('it exits 0 and prints no route context', () => {
          expect(result.exitCode).toEqual(0);
          expect(result.stdout).not.toContain('BOUND BEHAVIOR');
          expect(result).toMatchSnapshot();
        });
      });

      when('[t1] a route is bound to main, then the boot hook runs', () => {
        const result = useBeforeAll(async () => {
          const behaviorDir = path.join(
            scene.repoDir,
            '.behavior',
            'v1.boot-walk',
          );
          fs.mkdirSync(path.join(behaviorDir, '.bind'), { recursive: true });
          fs.writeFileSync(path.join(behaviorDir, '.bind', 'main.flag'), '');
          fs.writeFileSync(
            path.join(behaviorDir, '0.wish.md'),
            'wish = book a surf lesson\n',
          );
          return runBootHook();
        });

        then('it exits 0 and prints the bound route as context', () => {
          expect(result.exitCode).toEqual(0);
          expect(result.stdout).toContain('BOUND BEHAVIOR: v1.boot-walk');
          expect(result.stdout).toContain('wish = book a surf lesson');
          expect(result.stderr).toEqual('');
          expect(result).toMatchSnapshot();
        });
      });
    },
  );

  given('[case2] consumer repo with stale hook from prior version', () => {
    when('[t0] roles init --role behaver is executed', () => {
      const scene = useBeforeAll(async () => {
        const { repoDir } = genConsumerRepo({
          prefix: 'roles-init-cleanup-test',
          withClaudeDir: true,
        });

        // inject a stale hook that uses deprecated .agent/ path pattern.
        // setFileInRepo refuses any write that would leave the temp repo
        setFileInRepo({
          repoDir,
          path: REPO_CLAUDE_SETTINGS_PATH,
          content: JSON.stringify(
            {
              hooks: {
                SessionStart: [
                  {
                    matcher: '*',
                    hooks: [
                      {
                        type: 'command',
                        command:
                          '.agent/repo=bhuild/role=behaver/inits/claude.hooks/old-boot-behavior.sh',
                        timeout: 10,
                        author: 'repo=bhuild/role=behaver',
                      },
                    ],
                  },
                ],
              },
            },
            null,
            2,
          ),
        });

        return { repoDir };
      });

      const result = useBeforeAll(async () =>
        runRolesInit({
          repo: 'bhuild',
          role: 'behaver',
          repoDir: scene.repoDir,
        }),
      );

      then('exits with code 0', () => {
        expect(result.exitCode).toBe(0);
      });

      then('stale hook is cleaned and replaced', () => {
        const hooks = getHooksOfEvent({
          repoDir: scene.repoDir,
          event: 'SessionStart',
        });

        // stale hook should be removed
        expect(
          hooks.find((hook) => hook.command.includes('.agent/repo=bhuild')),
        ).toBeUndefined();

        // new hook should be present
        expect(
          hooks.find((hook) => hook.command.includes('boot-behavior')),
        ).toBeDefined();
      });
    });
  });
});
