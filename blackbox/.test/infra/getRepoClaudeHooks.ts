import fs from 'fs';
import path from 'path';

import { getRepoClaudeSettings } from './getRepoClaudeSettings';

/**
 * .what = the hook dispatch manifest path of a consumer repo, relative to its root
 * .why  = `rhachet roles init` (rhachet >= 1.54) binds each role hook as one manifest entry;
 *         the settings carry only the one dispatcher per event that reads it
 */
export const REPO_CLAUDE_HOOKS_MANIFEST_PATH = path.join(
  '.claude',
  'hooks.dispatch.manifest',
);

/**
 * .what = every role hook a consumer repo's roles bound, each with the brain event it is bound to
 * .why  = one read site for both binds rhachet writes: the role hooks in the dispatch
 *         manifest, and any hook still written straight into the settings. the dispatcher
 *         itself is excluded, since it names no role
 * .note = the event is the brain's own name, as rhachet wrote it; a caller filters by author or
 *         by an event it read from a bind, so no caller spells a brain event
 * .note = manifest fields split by \x1f: event · matcher · timeout · author · kind · path ·
 *         frame · args · command · when; a `#` line is a comment
 */
export const getRepoClaudeHooks = (input: {
  repoDir: string;
}): { event: string; command: string; author: string | null }[] => {
  // hooks written straight into the settings, past the dispatcher
  const fromSettings = Object.entries(
    getRepoClaudeSettings({ repoDir: input.repoDir }).hooks ?? {},
  ).flatMap(([event, matchers]) =>
    (matchers ?? [])
      .flatMap((matcher) => matcher.hooks ?? [])
      .filter((hook) => hook.author !== 'rhachet/hooks.dispatch')
      .map((hook) => ({
        event,
        command: hook.command,
        author: hook.author ?? null,
      })),
  );

  // hooks bound as manifest entries
  const manifestPath = path.join(input.repoDir, REPO_CLAUDE_HOOKS_MANIFEST_PATH);
  const fromManifest = fs.existsSync(manifestPath)
    ? fs
        .readFileSync(manifestPath, 'utf-8')
        .split('\n')
        .filter((line) => line.length > 0 && !line.startsWith('#'))
        .map((line) => line.split('\x1f'))
        .map((fields) => ({
          event: fields[0] ?? '',
          command: fields[8] ?? '',
          author: fields[3] ?? null,
        }))
    : [];

  return [...fromSettings, ...fromManifest];
};
