import { execSync, spawnSync } from 'child_process';
import fs from 'fs';
import path from 'path';
import { genTempDir, given, then, useThen, when } from 'test-fns';

/**
 * .what = a repo with this repo's real timestamp hook and its lock under .husky, then a
 *         change to the hook, then a run of the lock as pre-commit would
 * .why = the lock halts every commit on a mismatch, so its exit code and its words are the
 *        contract; a false halt would block every commit, a false pass would let a softened
 *        hook through
 */
const runLockAfter = (input: {
  slug: string;
  git: boolean;
  change: (args: { cwd: string; hook: string }) => void;
}): { status: number | null; stdout: string; stderr: string } => {
  const cwd = genTempDir({ slug: input.slug, git: input.git });
  const dirHooks = path.join(cwd, '.husky');
  fs.mkdirSync(dirHooks, { recursive: true });
  ['check.timestamps.sh', 'check.timestamps.lock.sh'].forEach((name) =>
    fs.copyFileSync(path.join(__dirname, name), path.join(dirHooks, name)),
  );
  if (input.git) execSync('git add .husky/check.timestamps.sh', { cwd });
  input.change({ cwd, hook: path.join(dirHooks, 'check.timestamps.sh') });
  const run = spawnSync('bash', ['.husky/check.timestamps.lock.sh'], { cwd });
  return {
    status: run.status,
    stdout: run.stdout.toString('utf-8'),
    stderr: run.stderr.toString('utf-8'),
  };
};

/**
 * .what = mask a git blob id, so a snap never pins the hash of an edited fixture
 * .why = the expected id is the lock's own constant and stays; a found id is the test's edit
 */
const asMaskedFoundId = (input: { text: string }): string =>
  input.text.replace(/found: [0-9a-f]{40}/g, 'found: <blob id>');

const HALT_CASES = [
  {
    description: 'the hook is deleted on disk',
    change: ({ hook }: { cwd: string; hook: string }) => fs.rmSync(hook),
    expect: {
      header: '.husky/check.timestamps.sh was deleted. restore the hook',
      found: 'absent (on disk)',
    },
  },
  {
    description: 'the hook on disk is edited',
    change: ({ hook }: { cwd: string; hook: string }) =>
      fs.appendFileSync(hook, '\n# an exemption for lessons.md\n'),
    expect: {
      header: '.husky/check.timestamps.sh was changed. revert the hook',
      found: '(on disk)',
    },
  },
  {
    description: 'an edit is staged, then reverted on disk',
    change: ({ cwd, hook }: { cwd: string; hook: string }) => {
      const original = fs.readFileSync(hook);
      fs.appendFileSync(hook, '\n# an exemption for lessons.md\n');
      execSync('git add .husky/check.timestamps.sh', { cwd });
      fs.writeFileSync(hook, original);
    },
    expect: {
      header:
        '.husky/check.timestamps.sh is not staged as it is on disk. stage it',
      found: '(in the index)',
    },
  },
  {
    description: 'the hook is dropped from the index, kept on disk',
    change: ({ cwd }: { cwd: string; hook: string }) =>
      execSync('git rm --cached --quiet .husky/check.timestamps.sh', { cwd }),
    expect: {
      header:
        '.husky/check.timestamps.sh is not staged as it is on disk. stage it',
      found: 'absent (in the index)',
    },
  },
];

describe('check.timestamps.lock', () => {
  given('[case1] the hook matches the declared id, on disk and in the index', () => {
    when('[t0] the lock runs', () => {
      const result = useThen('it passes', async () =>
        runLockAfter({ slug: 'timestamps-lock-intact', git: true, change: () => {} }),
      );

      then('it exits 0, silent', () => {
        expect(result.status).toEqual(0);
        expect(result.stderr).toEqual('');
        expect(result.stdout).toEqual('');
      });
    });
  });

  given('[case2] the hook differs from the declared id', () => {
    HALT_CASES.forEach((thisCase, index) =>
      when(`[t${index}] ${thisCase.description}`, () => {
        const result = useThen('the lock halts', async () =>
          runLockAfter({
            slug: `timestamps-lock-halt-${index}`,
            git: true,
            change: thisCase.change,
          }),
        );

        then('it exits 2, a constraint', () => {
          expect(result.status).toEqual(2);
          expect(result.stdout).toEqual('');
        });

        then('it names what went wrong, where, and the fix', () => {
          expect(result.stderr).toContain(
            `✋ ConstraintError: ${thisCase.expect.header}`,
          );
          expect(result.stderr).toContain(thisCase.expect.found);
          expect(result.stderr).toContain('fix: ');
        });

        then('the words a human reads are pinned', () => {
          expect(asMaskedFoundId({ text: result.stderr })).toMatchSnapshot();
        });
      }),
    );
  });

  given('[case3] a dir git cannot read as a repo', () => {
    when('[t0] the lock runs', () => {
      const result = useThen('it fails, and never says the hook changed', async () =>
        runLockAfter({ slug: 'timestamps-lock-no-repo', git: false, change: () => {} }),
      );

      then('it exits 1, a malfunction', () => {
        expect(result.status).toEqual(1);
      });

      then('it names the read that failed, and never calls the hook changed', () => {
        expect(result.stderr).toContain(
          '💥 MalfunctionError: git could not read the index, so the lock cannot verify .husky/check.timestamps.sh',
        );
        expect(result.stderr).not.toContain('was changed');
      });

      then('the words a human reads are pinned, git own lines masked', () => {
        expect(
          result.stderr.replace(/^(fatal|error):.*$/gm, '<a line from git>'),
        ).toMatchSnapshot();
      });
    });
  });
});
