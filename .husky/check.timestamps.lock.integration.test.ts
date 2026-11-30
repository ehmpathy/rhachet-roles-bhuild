import { execSync, spawnSync } from 'child_process';
import fs from 'fs';
import path from 'path';
import { genTempDir, given, then, useThen, when } from 'test-fns';

/**
 * .what = copy the real gate and its lock into a fresh dir, shape the dir, then run the lock
 * .why = the lock is what refuses a softened gate at commit; its exit code and its words are
 *        the contract, and each halt branch is reached only by a dir in that shape
 */
const runLockIn = (input: {
  slug: string;
  git: boolean;
  before?: (args: { cwd: string; hook: string }) => void;
}): { status: number | null; stdout: string; stderr: string } => {
  const cwd = genTempDir({ slug: input.slug, git: input.git });
  const dirHooks = path.join(cwd, '.husky');
  fs.mkdirSync(dirHooks, { recursive: true });
  ['check.timestamps.sh', 'check.timestamps.lock.sh'].forEach((name) =>
    fs.copyFileSync(path.join(__dirname, name), path.join(dirHooks, name)),
  );
  if (input.git) execSync('git add .husky/check.timestamps.sh', { cwd });
  input.before?.({ cwd, hook: path.join(dirHooks, 'check.timestamps.sh') });
  const run = spawnSync('bash', ['.husky/check.timestamps.lock.sh'], { cwd });
  return {
    status: run.status,
    stdout: run.stdout.toString('utf-8'),
    stderr: run.stderr.toString('utf-8'),
  };
};

/**
 * .what = mask each blob id the lock found, keep the one it expects
 * .why = a found id names an edit made at test time; the expected id is the practice's stamp
 */
const asMaskedFoundId = (input: { text: string }): string =>
  input.text.replace(/found: [0-9a-f]{40}/g, 'found: <blob id>');

describe('check.timestamps.lock', () => {
  given('[case1] the practice gate, intact and staged', () => {
    when('[t0] the lock runs', () => {
      const result = useThen('it passes', async () =>
        runLockIn({ slug: 'timestamps-lock-intact', git: true }),
      );

      then('it exits 0 and says naught', () => {
        expect(result).toEqual({ status: 0, stdout: '', stderr: '' });
      });
    });
  });

  given('[case2] the gate deleted from disk', () => {
    when('[t0] the lock runs', () => {
      const result = useThen('it halts', async () =>
        runLockIn({
          slug: 'timestamps-lock-deleted',
          git: true,
          before: ({ hook }) => fs.rmSync(hook),
        }),
      );

      then('it exits 2 and names the deletion', () => {
        expect(result.status).toEqual(2);
        expect(result.stderr).toContain(
          '✋ ConstraintError: .husky/check.timestamps.sh was deleted. restore the hook',
        );
        expect(result.stderr).toContain('├─ found: absent (on disk)');
      });

      then('the words a human reads are pinned', () => {
        expect(result.stderr).toMatchSnapshot();
      });
    });
  });

  given('[case3] the gate softened on disk', () => {
    when('[t0] the lock runs', () => {
      const result = useThen('it halts', async () =>
        runLockIn({
          slug: 'timestamps-lock-changed',
          git: true,
          before: ({ hook }) =>
            fs.appendFileSync(hook, '\n# an exemption crept in\n'),
        }),
      );

      then('it exits 2 and names the change, on disk', () => {
        expect(result.status).toEqual(2);
        expect(result.stderr).toContain(
          '✋ ConstraintError: .husky/check.timestamps.sh was changed. revert the hook',
        );
        expect(result.stderr).toMatch(/├─ found: [0-9a-f]{40} \(on disk\)/);
        expect(result.stderr).toContain('└─ fix: npx declapract apply --practice husky');
      });

      then('the words a human reads are pinned', () => {
        expect(asMaskedFoundId({ text: result.stderr })).toMatchSnapshot();
      });
    });
  });

  given('[case4] the gate intact on disk but dropped from the index', () => {
    when('[t0] the lock runs', () => {
      const result = useThen('it halts', async () =>
        runLockIn({
          slug: 'timestamps-lock-unstaged',
          git: true,
          before: ({ cwd }) =>
            execSync('git rm --cached --quiet .husky/check.timestamps.sh', { cwd }),
        }),
      );

      then('it exits 2 and names the cure: stage it', () => {
        expect(result.status).toEqual(2);
        expect(result.stderr).toContain(
          '✋ ConstraintError: .husky/check.timestamps.sh is not staged as it is on disk. stage it',
        );
        expect(result.stderr).toContain('├─ found: absent (in the index)');
        expect(result.stderr).toContain('└─ fix: git add .husky/check.timestamps.sh');
      });

      then('the words a human reads are pinned', () => {
        expect(result.stderr).toMatchSnapshot();
      });
    });
  });

  given('[case5] a softened gate staged, then reverted on disk', () => {
    when('[t0] the lock runs', () => {
      const result = useThen('it halts', async () =>
        runLockIn({
          slug: 'timestamps-lock-staged-edit',
          git: true,
          before: ({ cwd, hook }) => {
            const intact = fs.readFileSync(hook);
            fs.appendFileSync(hook, '\n# an exemption crept in\n');
            execSync('git add .husky/check.timestamps.sh', { cwd });
            fs.writeFileSync(hook, intact);
          },
        }),
      );

      then('it exits 2, since the commit would carry the staged edit', () => {
        expect(result.status).toEqual(2);
        expect(result.stderr).toMatch(/├─ found: [0-9a-f]{40} \(in the index\)/);
        expect(result.stderr).toContain('└─ fix: git add .husky/check.timestamps.sh');
      });
    });
  });

  given('[case6] a dir where git cannot read an index', () => {
    when('[t0] the lock runs', () => {
      const result = useThen('it fails', async () =>
        runLockIn({ slug: 'timestamps-lock-no-index', git: false }),
      );

      then('it exits 1, a malfunction, never a claim the gate changed', () => {
        expect(result.status).toEqual(1);
        expect(result.stderr).toContain(
          '💥 MalfunctionError: git could not read the index, so the lock cannot verify .husky/check.timestamps.sh',
        );
        expect(result.stderr).not.toContain('was changed');
      });

      then('the words a human reads are pinned', () => {
        expect(
          result.stderr
            .split('\n')
            .filter((line) => line.startsWith('💥') || /^ +[├└│]/.test(line))
            .join('\n'),
        ).toMatchSnapshot();
      });
    });
  });
});
