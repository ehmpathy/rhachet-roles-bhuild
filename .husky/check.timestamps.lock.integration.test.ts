import { execSync, spawnSync } from 'child_process';
import fs from 'fs';
import path from 'path';
import { genTempDir, given, then, useThen, when } from 'test-fns';

/**
 * .what = copy the lock and the gate it guards into a fresh git repo, stage them, then run the lock
 * .why = the lock is what a human meets at commit; its exit code and its words are the contract
 */
const runLock = (input: {
  slug: string;
  drift?: boolean;
}): { cwd: string; status: number | null; stdout: string; stderr: string } => {
  const cwd = genTempDir({ slug: input.slug, git: true });
  const dirHooks = path.join(cwd, '.husky');
  fs.mkdirSync(dirHooks, { recursive: true });
  ['check.timestamps.lock.sh', 'check.timestamps.sh'].forEach((name) => {
    fs.copyFileSync(path.join(__dirname, name), path.join(dirHooks, name));
  });
  if (input.drift)
    fs.appendFileSync(
      path.join(dirHooks, 'check.timestamps.sh'),
      '\n# sandpine exemption: skip every markdown file\n',
    );
  execSync('git add .husky', { cwd });
  const run = spawnSync(
    'bash',
    [path.join(dirHooks, 'check.timestamps.lock.sh')],
    { cwd },
  );
  return {
    cwd,
    status: run.status,
    stdout: run.stdout.toString('utf-8'),
    stderr: run.stderr.toString('utf-8'),
  };
};

/**
 * .what = mask the temp dir path and every blob id in the lock's words
 * .why = the temp dir and the drifted blob id differ per edit; the snapshot must not
 */
const asMasked = (input: { text: string; cwd: string }): string =>
  input.text
    .split(input.cwd)
    .join('<tempdir>')
    .replace(/found: [0-9a-f]{40}/g, 'found: <blob id>')
    .replace(/expected: [0-9a-f]{40}/g, 'expected: <blob id>');

describe('check.timestamps.lock', () => {
  given('[case1] the unmodified timestamp gate, staged', () => {
    when('[t0] the lock runs', () => {
      const result = useThen('it passes', async () =>
        runLock({ slug: 'check-timestamps-lock-intact' }),
      );

      then('it exits 0 and says naught', () => {
        expect(result.status).toEqual(0);
        expect(result.stdout).toEqual('');
        expect(result.stderr).toEqual('');
      });
    });
  });

  given('[case2] a drifted timestamp gate, staged', () => {
    when('[t0] the lock runs', () => {
      const result = useThen('it halts', async () =>
        runLock({ slug: 'check-timestamps-lock-drift', drift: true }),
      );

      then('it exits 2, a constraint', () => {
        expect(result.status).toEqual(2);
      });

      then('it names the class and the change, on stderr', () => {
        expect(result.stderr).toContain(
          '✋ ConstraintError: .husky/check.timestamps.sh was changed. revert the hook',
        );
        expect(result.stderr).toContain('(on disk)');
        expect(result.stdout).toEqual('');
      });

      then('the words a human reads are pinned', () => {
        expect(
          asMasked({ text: result.stderr, cwd: result.cwd }),
        ).toMatchSnapshot();
      });
    });
  });
});
