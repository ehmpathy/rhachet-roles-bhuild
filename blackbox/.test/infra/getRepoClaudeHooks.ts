import fs from 'fs';
import path from 'path';

/**
 * .what = the hook dispatch manifest path of a consumer repo, relative to its root
 * .why  = rhachet >= 1.54 binds role hooks into `hooks.dispatch.manifest`, reached via the
 *         `.claude` link; the repo settings keep only one dispatch command per event
 */
export const REPO_CLAUDE_HOOKS_MANIFEST_PATH = path.join(
  '.claude',
  'hooks.dispatch.manifest',
);

/**
 * .what = every role hook a consumer repo's roles bound, read from its dispatch manifest
 * .why  = one read site, so every test checks hooks where rhachet writes them
 * .note = each hook line has a comment line above it, `# event · matcher · timeout · author ·
 *         command`; the comment is the one shape with a plain separator, so it is the one read
 */
export const getRepoClaudeHooks = (input: {
  repoDir: string;
}): { event: string; matcher: string; author: string; command: string }[] => {
  const manifestPath = path.join(
    input.repoDir,
    REPO_CLAUDE_HOOKS_MANIFEST_PATH,
  );
  if (!fs.existsSync(manifestPath))
    throw new Error(
      [
        `repo hook manifest absent`,
        `  where: ${manifestPath}`,
        `  fix:   run \`rhachet roles init\` in the consumer repo before you read its hooks`,
      ].join('\n'),
    );
  return fs
    .readFileSync(manifestPath, 'utf-8')
    .split('\n')
    .filter((line) => line.startsWith('# ') && line.includes(' · '))
    .map((line) => line.slice(2).split(' · '))
    .filter((parts) => parts.length >= 5)
    .map((parts) => ({
      event: parts[0]!,
      matcher: parts[1]!,
      author: parts[3]!,
      command: parts.slice(4).join(' · '),
    }));
};
