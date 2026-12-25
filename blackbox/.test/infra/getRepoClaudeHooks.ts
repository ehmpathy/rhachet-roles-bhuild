import fs from 'fs';
import path from 'path';

import { getRepoClaudeSettings } from './getRepoClaudeSettings';

/**
 * .what = the hook dispatch manifest path of a consumer repo, relative to its root
 * .why  = `rhachet roles init` (rhachet >= 1.54) writes each role hook into this manifest;
 *         the repo settings hold only one dispatch call per event, which reads it
 */
export const REPO_CLAUDE_HOOKS_MANIFEST_PATH = path.join(
  '.claude',
  'hooks.dispatch.manifest',
);

/**
 * .what = one hook a consumer repo binds, under the claude event that fires it
 */
export interface RepoClaudeHook {
  event: string;
  command: string;
  author?: string;
}

/**
 * .what = every role hook in the manifest, one per header line
 * .why  = each hook's header reads `# <event> · <matcher> · <timeout> · <author> · <command>`;
 *         the command is all text after the fourth separator
 */
const getAllHooksOfManifest = (input: { manifest: string }): RepoClaudeHook[] =>
  input.manifest
    .split('\n')
    .filter((line) => line.startsWith('# ') && line.split(' · ').length >= 5)
    .map((line) => {
      const fields = line.slice('# '.length).split(' · ');
      return {
        event: fields[0]!,
        author: fields[3]!,
        command: fields.slice(4).join(' · '),
      };
    });

/**
 * .what = every hook a consumer repo's roles bound, from the settings and the manifest
 * .why  = one read site, so every test checks hooks where rhachet writes them, whether
 *         inline in the settings or in the dispatch manifest
 */
export const getRepoClaudeHooks = (input: {
  repoDir: string;
}): RepoClaudeHook[] => {
  // inline hooks in the settings, of every event
  const settings = getRepoClaudeSettings({ repoDir: input.repoDir });
  const hooksInline = Object.entries(settings.hooks ?? {}).flatMap(
    ([event, matchers]) =>
      matchers
        .flatMap((matcher) => matcher.hooks ?? [])
        .map((hook) => ({ event, command: hook.command, author: hook.author })),
  );

  // role hooks in the dispatch manifest, when rhachet wrote one
  const manifestPath = path.join(
    input.repoDir,
    REPO_CLAUDE_HOOKS_MANIFEST_PATH,
  );
  const hooksDispatched = fs.existsSync(manifestPath)
    ? getAllHooksOfManifest({
        manifest: fs.readFileSync(manifestPath, 'utf-8'),
      })
    : [];

  return [...hooksInline, ...hooksDispatched];
};
