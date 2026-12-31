import path from 'path';

import {
  type ClaudeHookFound,
  getAllClaudeHooksOfBrainDir,
} from '../../../src/.test/utils/getAllClaudeHooksOfBrainDir';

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
 * .what = every hook claude runs in a consumer repo, for one event
 * .why  = one read site, so every test checks the hooks its roles bound, wherever
 *         rhachet writes them
 */
export const getAllRepoClaudeHooks = (input: {
  repoDir: string;
  event: string;
}): ClaudeHookFound[] =>
  getAllClaudeHooksOfBrainDir({
    brainDir: path.dirname(path.join(input.repoDir, REPO_CLAUDE_SETTINGS_PATH)),
  }).filter((hook) => hook.event === input.event);
