import fs from 'fs';
import path from 'path';
import { given, then, useBeforeAll, when } from 'test-fns';

import {
  genConsumerRepo,
  getRepoClaudeSettings,
  REPO_CLAUDE_SETTINGS_PATH,
  runRolesInit,
  setFileInRepo,
} from '../.test/infra';

/**
 * .what = the hooks rhachet's hooks.dispatch runs under one claude event, from its manifest
 * .why  = since rhachet 1.54 the settings name only hooks.dispatch; each role's hook is a
 *         manifest record, which the manifest also prints as `# event · matcher · timeout ·
 *         author · command` above it
 */
const getHooksOfManifest = (input: {
  repoDir: string;
  event: string;
}): { command: string; author?: string }[] => {
  const pathManifest = path.join(
    input.repoDir,
    '.claude',
    'hooks.dispatch.manifest',
  );
  if (!fs.existsSync(pathManifest)) return [];
  return fs
    .readFileSync(pathManifest, 'utf8')
    .split('\n')
    .filter((line) => line.startsWith(`# ${input.event} · `))
    .flatMap((line) => {
      const [, , , author, ...command] = line.slice(2).split(' · ');
      return author ? [{ author, command: command.join(' · ') }] : [];
    });
};

/**
 * .what = the hooks under one claude event, flattened across matchers and the dispatch manifest
 * .why  = each assertion asks about hooks, not the matcher shape that groups them
 */
const getHooksOfEvent = (input: {
  repoDir: string;
  event: string;
}): { command: string; author?: string }[] => [
  ...(
    getRepoClaudeSettings({ repoDir: input.repoDir }).hooks?.[input.event] ?? []
  ).flatMap((matcher) => matcher.hooks ?? []),
  ...getHooksOfManifest(input),
];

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

      then('binds hooks at the repo level: the repo settings, or the dispatch manifest they name', () => {
        // rhachet binds role hooks into .claude/settings.of.repo.json — never the
        // .claude/settings.json beside it, which links to the host's own settings.
        // since rhachet 1.54 those settings name only hooks.dispatch, and each hook is a record of
        // .claude/hooks.dispatch.manifest; both are the repo level, so both are read
        const hooks = getHooksOfEvent({
          repoDir: scene.repoDir,
          event: 'SessionStart',
        });
        expect(
          hooks.some((hook) =>
            hook.command.includes('sessionstart.boot-behavior'),
          ),
        ).toBe(true);
      });

      then('hook command uses rhachet run --init pattern', () => {
        const bootHook = getHooksOfEvent({
          repoDir: scene.repoDir,
          event: 'SessionStart',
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
