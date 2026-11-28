import fs from 'fs';
import path from 'path';

import { getRepoClaudeSettings } from './getRepoClaudeSettings';

/**
 * .what = the dispatch manifest path of a consumer repo, relative to its root
 * .why  = `rhachet roles init` (rhachet >= 1.54) writes each role hook into this
 *         manifest; the settings file holds only the one dispatcher line per event
 */
export const REPO_CLAUDE_HOOKS_MANIFEST_PATH = path.join(
  '.claude',
  'hooks.dispatch.manifest',
);

/**
 * .what = the author the dispatcher line carries in the settings file
 * .why  = that line routes to the manifest; it is no role hook of its own
 */
const AUTHOR_OF_DISPATCHER = 'rhachet/hooks.dispatch';

/**
 * .what = the role hooks of one manifest, read from its `#` header lines
 * .why  = each entry opens with `# <event> · <matcher> · <timeout> · <author> · <command>`,
 *         the human-read form of the row below it
 */
const getHooksOfManifest = (input: {
  repoDir: string;
}): { event: string; matcher: string; author: string; command: string }[] => {
  const manifestPath = path.join(input.repoDir, REPO_CLAUDE_HOOKS_MANIFEST_PATH);
  if (!fs.existsSync(manifestPath)) return [];
  return fs
    .readFileSync(manifestPath, 'utf-8')
    .split('\n')
    .filter((line) => line.startsWith('# '))
    .map((line) => line.slice(2).split(' · '))
    .filter((cells) => cells.length >= 5)
    .map(([event, matcher, , author, ...command]) => ({
      event: event!,
      matcher: matcher!,
      author: author!,
      command: command.join(' · '),
    }));
};

/**
 * .what = every role hook a consumer repo binds under one claude event
 * .why  = one read site for both homes a hook can sit in: the dispatch manifest
 *         init writes, and any role hook still direct in the settings file (a stale
 *         one a test plants must stay visible, so its cleanup can be asserted)
 */
export const getRepoClaudeHooksOfEvent = (input: {
  repoDir: string;
  event: string;
}): { command: string; author?: string }[] => {
  const hooksOfSettings = (
    getRepoClaudeSettings({ repoDir: input.repoDir }).hooks?.[input.event] ?? []
  )
    .flatMap((matcher) => matcher.hooks ?? [])
    .filter((hook) => hook.author !== AUTHOR_OF_DISPATCHER);
  const hooksOfManifest = getHooksOfManifest({ repoDir: input.repoDir })
    .filter((hook) => hook.event === input.event)
    .map((hook) => ({ command: hook.command, author: hook.author }));
  return [...hooksOfSettings, ...hooksOfManifest];
};
