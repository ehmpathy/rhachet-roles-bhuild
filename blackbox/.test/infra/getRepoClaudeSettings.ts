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
 * .what = reads the repo-level claude settings a consumer repo's roles bound
 * .why  = one read site, so every test checks hooks where rhachet writes them
 */
export const getRepoClaudeSettings = (input: {
  repoDir: string;
}): {
  hooks?: Record<
    string,
    { matcher?: string; hooks?: { command: string; author?: string }[] }[]
  >;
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
  return JSON.parse(fs.readFileSync(settingsPath, 'utf-8'));
};

/**
 * .what = the dispatch manifest rhachet writes beside the repo-level claude settings
 * .why  = rhachet >= 1.54 moves role hooks out of settings.of.repo.json into this manifest,
 *         which ./node_modules/rhachet/bin/hooks.dispatch.sh runs per event
 */
export const REPO_CLAUDE_MANIFEST_PATH = path.join(
  '.claude',
  'hooks.dispatch.manifest',
);

/**
 * .what = every role hook a consumer repo's claude would run, from the manifest and the settings
 * .why  = one read site for hooks wherever rhachet writes them; the manifest record is
 *         event, matcher, timeout, author, kind, path, frame, args, command, when
 *         split by \x1f, and lines that lead with # are comments
 */
export const getRepoClaudeHooks = (input: {
  repoDir: string;
}): { event: string; command: string; author?: string }[] => {
  const manifestPath = path.join(input.repoDir, REPO_CLAUDE_MANIFEST_PATH);
  const fromManifest = fs.existsSync(manifestPath)
    ? fs
        .readFileSync(manifestPath, 'utf-8')
        .split('\n')
        .filter((line) => line.length > 0 && !line.startsWith('#'))
        .flatMap((line) => {
          const fields = line.split('\x1f');
          return [
            {
              event: fields[0]!,
              author: fields[3],
              command: fields[8] ?? '',
            },
          ];
        })
    : [];
  const settings = fs.existsSync(
    path.join(input.repoDir, REPO_CLAUDE_SETTINGS_PATH),
  )
    ? getRepoClaudeSettings({ repoDir: input.repoDir })
    : {};
  const fromSettings = Object.entries(settings.hooks ?? {}).flatMap(
    ([event, matchers]) =>
      matchers
        .flatMap((matcher) => matcher.hooks ?? [])
        .flatMap((hook) => [{ event, ...hook }]),
  );
  return [...fromManifest, ...fromSettings];
};
