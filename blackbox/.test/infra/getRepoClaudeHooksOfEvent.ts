import fs from 'fs';
import path from 'path';

import { getRepoClaudeSettings } from './getRepoClaudeSettings';

/**
 * .what = the hook dispatch manifest path of a consumer repo, relative to its root
 * .why  = rhachet >= 1.54 writes each role hook here, and the settings call one dispatch
 *         command per event; the manifest is where a role's own hook command lives
 */
export const REPO_CLAUDE_HOOKS_MANIFEST_PATH = path.join(
  '.claude',
  'hooks.dispatch.manifest',
);

/**
 * .what = the manifest v1 field positions a test reads
 * .why  = one declaration of the line layout rhachet writes: event, matcher, timeout, author,
 *         kind, path, banner, args, command, then a tail field
 */
const MANIFEST_FIELD = { event: 0, author: 3, command: 8 } as const;

/**
 * .what = the hooks a consumer repo's roles bound under one claude event, as
 *         `{ command, author }`, from both homes rhachet writes them to
 * .why  = rhachet < 1.54 wrote each hook inline in the settings; rhachet >= 1.54 writes it
 *         as a manifest line. a test asks about the hook, not the home, so it reads both
 */
export const getRepoClaudeHooksOfEvent = (input: {
  repoDir: string;
  event: string;
}): { command: string; author?: string }[] => {
  // the hooks inline in the settings; a dispatch call names no role, so it is no role hook
  const hooksInline = (
    getRepoClaudeSettings({ repoDir: input.repoDir }).hooks?.[input.event] ?? []
  )
    .flatMap((matcher) => matcher.hooks ?? [])
    .filter((hook) => !hook.command.includes('hooks.dispatch.sh'));

  // the hooks in the manifest, if init wrote one
  const manifestPath = path.join(input.repoDir, REPO_CLAUDE_HOOKS_MANIFEST_PATH);
  if (!fs.existsSync(manifestPath)) return hooksInline;
  const hooksOfManifest = fs
    .readFileSync(manifestPath, 'utf-8')
    .split('\n')
    .filter((line) => line.length > 0 && !line.startsWith('#'))
    .flatMap((line) => {
      const fields = line.split('\x1f');
      if (fields[MANIFEST_FIELD.event] !== input.event) return [];
      return [
        {
          command: fields[MANIFEST_FIELD.command] ?? '',
          author: fields[MANIFEST_FIELD.author],
        },
      ];
    });

  return [...hooksInline, ...hooksOfManifest];
};
