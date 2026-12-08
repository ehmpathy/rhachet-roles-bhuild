import { execSync, spawnSync } from 'child_process';
import fs from 'fs';
import path from 'path';
import { genTempDir, given, then, useThen, when } from 'test-fns';

/**
 * .what = copy the practice's timestamp gate and its lock into a fresh git repo, commit them,
 *         tamper per case, then run the lock as pre-commit does
 * .why = the lock's halt is its whole value; each tamper path a human can reach is its contract
 * .note = the lock and the gate are the husky practice's own copies (declapract-typescript-ehmpathy)
 */
const runLockAfter = (input: {
  slug: string;
  tamper: (args: { cwd: string; hook: string }) => void;
}): { status: number | null; stdout: string; stderr: string } => {
  const cwd = genTempDir({ slug: input.slug, git: true });

  // adopt the practice: both files, committed, as a repo that applied it has them
  const dirHooks = path.join(cwd, '.husky');
  fs.mkdirSync(dirHooks, { recursive: true });
  ['check.timestamps.sh', 'check.timestamps.lock.sh'].forEach((name) => {
    fs.copyFileSync(path.join(__dirname, name), path.join(dirHooks, name));
    fs.chmodSync(path.join(dirHooks, name), 0o755);
  });
  execSync('git add .husky', { cwd });
  execSync(
    'git -c user.name=bert -c user.email=bert@example.com commit -q -m "husky practice"',
    { cwd },
  );

  // tamper, then run the lock from the repo root, as pre-commit sources it
  input.tamper({ cwd, hook: path.join(dirHooks, 'check.timestamps.sh') });
  const run = spawnSync('bash', ['.husky/check.timestamps.lock.sh'], { cwd });
  return {
    status: run.status,
    stdout: run.stdout.toString('utf-8'),
    stderr: run.stderr.toString('utf-8'),
  };
};

/**
 * .what = mask each blob id the lock found, keep the one it expected
 * .why = a tampered hook's blob id varies with the tamper; the lock's words are the contract
 */
const asMaskedFoundId = (input: { text: string }): string =>
  input.text.replace(/found: [0-9a-f]{40}/g, 'found: <blob id>');

/**
 * .what = mask each line git itself printed, keep the lock's own lines
 * .why = git's words vary by version; the lock's words are the contract
 */
const asMaskedGitLines = (input: { text: string }): string =>
  input.text
    .split('\n')
    .map((line) =>
      line.startsWith('💥') || line.startsWith('   ') || line === ''
        ? line
        : '<a line from git>',
    )
    .join('\n');

describe('check.timestamps.lock', () => {
  given('[case1] the hook as the practice declared it, on disk and staged', () => {
    when('[t0] the lock runs', () => {
      const result = useThen('it passes', async () =>
        runLockAfter({ slug: 'timestamps-lock-intact', tamper: () => {} }),
      );

      then('it exits 0 and says naught', () => {
        expect(result).toEqual({ status: 0, stdout: '', stderr: '' });
      });
    });
  });

  given('[case2] the hook edited on disk (an exemption added)', () => {
    when('[t0] the lock runs', () => {
      const result = useThen('it halts', async () =>
        runLockAfter({
          slug: 'timestamps-lock-edited',
          tamper: ({ hook }) =>
            fs.appendFileSync(hook, '\n# skip lessons.md too\n'),
        }),
      );

      then('it exits 2, a constraint', () => {
        expect(result.status).toEqual(2);
      });

      then('it says the hook was changed, on disk, and names the cure', () => {
        expect(result.stderr).toContain(
          '✋ ConstraintError: .husky/check.timestamps.sh was changed. revert the hook',
        );
        expect(result.stderr).toContain('(on disk)');
        expect(result.stderr).toContain(
          'fix: npx declapract apply --practice husky',
        );
        expect(result.stdout).toEqual('');
      });

      then('the words a human reads are pinned', () => {
        expect(asMaskedFoundId({ text: result.stderr })).toMatchSnapshot();
      });
    });
  });

  given('[case3] the hook deleted on disk', () => {
    when('[t0] the lock runs', () => {
      const result = useThen('it halts', async () =>
        runLockAfter({
          slug: 'timestamps-lock-deleted',
          tamper: ({ hook }) => fs.rmSync(hook),
        }),
      );

      then('it exits 2, and says to restore the hook', () => {
        expect(result.status).toEqual(2);
        expect(result.stderr).toContain(
          '✋ ConstraintError: .husky/check.timestamps.sh was deleted. restore the hook',
        );
        expect(result.stderr).toContain('found: absent (on disk)');
      });

      then('the words a human reads are pinned', () => {
        expect(result.stderr).toMatchSnapshot();
      });
    });
  });

  given('[case4] the hook dropped from the index, kept on disk', () => {
    when('[t0] the lock runs', () => {
      const result = useThen('it halts', async () =>
        runLockAfter({
          slug: 'timestamps-lock-uncached',
          tamper: ({ cwd }) =>
            execSync('git rm -q --cached .husky/check.timestamps.sh', { cwd }),
        }),
      );

      then('it exits 2, and says to stage the hook as it is on disk', () => {
        expect(result.status).toEqual(2);
        expect(result.stderr).toContain(
          '✋ ConstraintError: .husky/check.timestamps.sh is not staged as it is on disk. stage it',
        );
        expect(result.stderr).toContain('found: absent (in the index)');
        expect(result.stderr).toContain('fix: git add .husky/check.timestamps.sh');
      });

      then('the words a human reads are pinned', () => {
        expect(result.stderr).toMatchSnapshot();
      });
    });
  });

  given('[case5] an edit staged, then reverted on disk', () => {
    when('[t0] the lock runs', () => {
      const result = useThen('it halts', async () =>
        runLockAfter({
          slug: 'timestamps-lock-staged-edit',
          tamper: ({ cwd, hook }) => {
            const original = fs.readFileSync(hook);
            fs.appendFileSync(hook, '\n# skip lessons.md too\n');
            execSync('git add .husky/check.timestamps.sh', { cwd });
            fs.writeFileSync(hook, original);
          },
        }),
      );

      then('it exits 2: the commit would carry the staged edit', () => {
        expect(result.status).toEqual(2);
        expect(result.stderr).toContain('(in the index)');
        expect(result.stderr).toContain('fix: git add .husky/check.timestamps.sh');
      });

      then('the words a human reads are pinned', () => {
        expect(asMaskedFoundId({ text: result.stderr })).toMatchSnapshot();
      });
    });
  });

  given('[case6] an index git cannot read', () => {
    when('[t0] the lock runs', () => {
      const result = useThen('it fails', async () =>
        runLockAfter({
          slug: 'timestamps-lock-index-corrupt',
          tamper: ({ cwd }) =>
            fs.writeFileSync(path.join(cwd, '.git', 'index'), 'not an index'),
        }),
      );

      then('it exits 1, a malfunction, and never says the hook changed', () => {
        expect(result.status).toEqual(1);
        expect(result.stderr).toContain(
          '💥 MalfunctionError: git could not read the index, so the lock cannot verify .husky/check.timestamps.sh',
        );
        expect(result.stderr).not.toContain('was changed');
      });

      then('the words a human reads are pinned', () => {
        expect(asMaskedGitLines({ text: result.stderr })).toMatchSnapshot();
      });
    });
  });
});
