import fs from 'fs';
import path from 'path';

import { asHooksOfDispatchManifest } from '../../../src/.test/utils/asHooksOfDispatchManifest';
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
 * .what = the role hooks of one consumer repo's manifest; none when it has no manifest
 */
const getHooksOfManifest = (input: {
  repoDir: string;
}): { event: string; matcher: string; author: string; command: string }[] => {
  const manifestPath = path.join(input.repoDir, REPO_CLAUDE_HOOKS_MANIFEST_PATH);
  if (!fs.existsSync(manifestPath)) return [];
  return asHooksOfDispatchManifest({
    manifest: fs.readFileSync(manifestPath, 'utf-8'),
  });
};

/**
 * .what = the role hooks the settings file binds direct under one event; the dispatcher line left out
 */
const getRoleHooksOfSettings = (input: {
  settings: ReturnType<typeof getRepoClaudeSettings>;
  event: string;
}): { command: string; author?: string }[] =>
  (input.settings.hooks?.[input.event] ?? [])
    .flatMap((matcher) => matcher.hooks ?? [])
    .filter((hook) => hook.author !== AUTHOR_OF_DISPATCHER);

/**
 * .what = the manifest hooks of one event, in the shape the settings hooks take
 */
const getRoleHooksOfManifestByEvent = (input: {
  hooks: { event: string; author: string; command: string }[];
  event: string;
}): { command: string; author: string }[] =>
  input.hooks
    .filter((hook) => hook.event === input.event)
    .map((hook) => ({ command: hook.command, author: hook.author }));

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
  const hooksOfSettings = getRoleHooksOfSettings({
    settings: getRepoClaudeSettings({ repoDir: input.repoDir }),
    event: input.event,
  });
  const hooksOfManifest = getRoleHooksOfManifestByEvent({
    hooks: getHooksOfManifest({ repoDir: input.repoDir }),
    event: input.event,
  });
  return [...hooksOfSettings, ...hooksOfManifest];
};
