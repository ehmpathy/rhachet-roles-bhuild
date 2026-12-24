import fs from 'fs';
import path from 'path';

/**
 * .what = the repo-level claude settings path of a consumer repo, relative to its root
 * .why  = `rhachet roles init` (rhachet >= 1.50) binds role hooks into the actor brain
 *         dir's `settings.of.repo.json`, reached via the `.claude` link. the
 *         `.claude/settings.json` beside it links on to the host's own
 *         `~/.claude/settings.json`, so a test must never read or write role hooks there
 */
export const REPO_CLAUDE_SETTINGS_PATH = path.join(
  '.claude',
  'settings.of.repo.json',
);

/**
 * .what = the hook manifest path of a consumer repo, relative to its root
 * .why  = rhachet >= 1.55 writes each role hook command into the manifest; the repo settings
 *         carry one dispatch command that reads it, so the manifest names each hook
 */
export const REPO_HOOK_MANIFEST_PATH = path.join(
  '.claude',
  'hooks.dispatch.manifest',
);

type RepoHooks = Record<
  string,
  { matcher?: string; hooks?: { command: string; author?: string }[] }[]
>;

/**
 * .what = the hooks a manifest names, grouped by event
 * .why  = each `# <event> · <matcher> · <timeout> · <author> · <command>` comment carries a hook whole
 */
const getAllHooksFromManifest = (input: { manifest: string }): RepoHooks =>
  input.manifest
    .split('\n')
    .filter((line) => line.startsWith('# '))
    .reduce<RepoHooks>((hooks, line) => {
      const [event, matcher, , author, ...rest] = line.slice(2).split(' · ');
      const command = rest.join(' · ');
      if (!event || !command) return hooks;
      return {
        ...hooks,
        [event]: [
          ...(hooks[event] ?? []),
          { matcher, hooks: [{ command, author }] },
        ],
      };
    }, {});

/**
 * .what = reads the repo-level claude settings a consumer repo's roles bound
 * .why  = one read site, so every test checks hooks where rhachet writes them: the settings
 *         file, plus the manifest its dispatch command reads
 */
export const getRepoClaudeSettings = (input: {
  repoDir: string;
}): {
  hooks?: RepoHooks;
} => {
  const settingsPath = path.join(input.repoDir, REPO_CLAUDE_SETTINGS_PATH);
  if (!fs.existsSync(settingsPath))
    throw new Error(
      [
        `repo claude settings absent`,
        `  where: ${settingsPath}`,
        `  fix:   run \`rhachet roles init\` in the consumer repo before you read its hooks`,
      ].join('\n'),
    );
  const settings = JSON.parse(fs.readFileSync(settingsPath, 'utf-8'));
  const manifestPath = path.join(input.repoDir, REPO_HOOK_MANIFEST_PATH);
  if (!fs.existsSync(manifestPath)) return settings;
  const fromManifest = getAllHooksFromManifest({
    manifest: fs.readFileSync(manifestPath, 'utf-8'),
  });
  const events = Object.keys({ ...settings.hooks, ...fromManifest });
  return {
    ...settings,
    hooks: Object.fromEntries(
      events.flatMap((event) => [
        [
          event,
          [...(settings.hooks?.[event] ?? []), ...(fromManifest[event] ?? [])],
        ],
      ]),
    ),
  };
};
