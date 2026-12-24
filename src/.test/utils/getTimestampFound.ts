import { execSync, spawnSync } from 'child_process';
import * as fs from 'fs';
import * as path from 'path';
import { genTempDir } from 'test-fns';

/**
 * .what = the first line of content the commit gate would reject for a timestamp, or null
 * .why = one check for every test that asserts a written file or task body carries no clock
 *
 * .note = runs the gate itself, .husky/check.timestamps.sh, on the content staged in a fresh
 *         git repo. the gate is a practice file under lock and has no exemptions, so its own
 *         verdict is the only grade that cannot drift from the commit a human meets; a copy
 *         of its pattern here would be a second source for the same rule
 */
export const getTimestampFound = (input: { content: string }): string | null => {
  const cwd = genTempDir({ slug: 'timestamp-found', git: true });
  fs.writeFileSync(path.join(cwd, 'content.md'), input.content);
  execSync('git add content.md', { cwd });
  const run = spawnSync(
    'bash',
    [path.join(__dirname, '..', '..', '..', '.husky', 'check.timestamps.sh')],
    { cwd },
  );

  // a halt other than the constraint is a fault in the gate, never a clean pass
  if (run.status === 0) return null;
  if (run.status !== 2)
    throw new Error(
      `check.timestamps faulted (exit ${run.status}): ${run.stderr.toString('utf-8')}`,
    );

  // the gate names the line number of the first match, as `file: content.md:<line>`
  const lineNumber = Number(
    run.stderr.toString('utf-8').match(/content\.md:(\d+)/)?.[1],
  );
  return input.content.split('\n')[lineNumber - 1] ?? null;
};
