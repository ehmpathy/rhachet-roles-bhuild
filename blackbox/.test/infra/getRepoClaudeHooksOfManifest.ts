import fs from 'fs';
import path from 'path';

/**
 * .what = the hooks dispatch manifest path of a consumer repo, relative to its root
 * .why  = `rhachet roles init` (rhachet >= 1.54) writes each role hook into this manifest;
 *         the repo settings name only the dispatcher (`hooks.dispatch.sh`), which runs the
 *         manifest entries of each event
 */
export const REPO_CLAUDE_HOOKS_MANIFEST_PATH = path.join(
  '.claude',
  'hooks.dispatch.manifest',
);

/**
 * .what = reads the role hooks a consumer repo's `roles init` wrote into the manifest
 * .why  = one read site, so every test checks hooks where rhachet writes them
 * .note = one entry per line, fields split by the unit separator: event, matcher, timeout,
 *         author, kind, path, banner, args, command. a `#` line is a human gloss
 */
export const getRepoClaudeHooksOfManifest = (input: {
  repoDir: string;
}): {
  event: string;
  matcher: string;
  timeoutSec: number;
  author: string;
  command: string;
}[] => {
  const manifestPath = path.join(
    input.repoDir,
    REPO_CLAUDE_HOOKS_MANIFEST_PATH,
  );
  if (!fs.existsSync(manifestPath))
    throw new Error(
      [
        `repo claude hooks manifest absent`,
        `  where: ${manifestPath}`,
        `  fix:   run \`rhachet roles init\` in the consumer repo before you read its hooks`,
      ].join('\n'),
    );
  return fs
    .readFileSync(manifestPath, 'utf-8')
    .split('\n')
    .filter((line) => line.length > 0 && !line.startsWith('#'))
    .map((line) => line.split('\x1f'))
    .map((fields) => ({
      event: fields[0] ?? '',
      matcher: fields[1] ?? '',
      timeoutSec: Number(fields[2]),
      author: fields[3] ?? '',
      command: fields[8] ?? '',
    }));
};
