import { execSync, spawnSync } from 'child_process';
import fs from 'fs';
import path from 'path';
import { genTempDir, given, then, useThen, when } from 'test-fns';

const GIT_AS_BERT = 'git -c user.name=bert -c user.email=bert@example.com';

/**
 * .what = mask each line git itself printed, keep the reminder's own lines
 * .why = git's words vary by version and name a temp path; the reminder's words are the contract
 */
const asMaskedGitLines = (input: { text: string }): string =>
  input.text
    .split('\n')
    .map((line) =>
      line.startsWith('💥') || line === '' ? line : '<a line from git>',
    )
    .join('\n');

/**
 * .what = build a fresh git repo by a list of commits, then run this repo's real lockfile reminder
 * .why = the reminder is what a human meets after a checkout or merge; its words are the contract
 * .note = the reminder is the husky practice's own copy (declapract-typescript-ehmpathy)
 */
const runReminderAfter = (input: {
  slug: string;
  commits: { files: Record<string, string> }[];
  inRepo?: boolean;
  viaClone?: boolean;
  priorTreeLost?: boolean;
}): { status: number | null; stdout: string; stderr: string } => {
  const cwdSource = genTempDir({ slug: input.slug, git: input.inRepo ?? true });
  input.commits.forEach((commit, index) => {
    Object.entries(commit.files).forEach(([file, content]) =>
      fs.writeFileSync(path.join(cwdSource, file), content),
    );
    execSync('git add -A', { cwd: cwdSource });
    execSync(`${GIT_AS_BERT} commit -q --allow-empty -m "lesson ${index}"`, {
      cwd: cwdSource,
    });
  });

  // a fresh clone has one reflog entry, so no prior HEAD, as a human meets on first checkout
  const cwd = input.viaClone
    ? path.join(genTempDir({ slug: `${input.slug}-clone` }), 'repo')
    : cwdSource;
  if (input.viaClone) execSync(`git clone -q "${cwdSource}" "${cwd}"`);

  // a lost tree object: the prior HEAD still resolves, but git cannot list what changed since it
  if (input.priorTreeLost) {
    const tree = execSync("git rev-parse 'HEAD@{1}^{tree}'", { cwd })
      .toString('utf-8')
      .trim();
    fs.rmSync(path.join(cwd, '.git', 'objects', tree.slice(0, 2), tree.slice(2)));
  }

  const run = spawnSync('bash', [path.join(__dirname, 'check.lockfile.sh')], {
    cwd,
  });
  return {
    status: run.status,
    stdout: run.stdout.toString('utf-8'),
    stderr: run.stderr.toString('utf-8'),
  };
};

describe('check.lockfile', () => {
  given('[case1] the last commit changed pnpm-lock.yaml', () => {
    when('[t0] the reminder runs', () => {
      const result = useThen('it reminds', async () =>
        runReminderAfter({
          slug: 'check-lockfile-changed',
          commits: [
            { files: { 'pnpm-lock.yaml': 'lockfileVersion: 9\n' } },
            { files: { 'pnpm-lock.yaml': 'lockfileVersion: 9\n# surf\n' } },
          ],
        }),
      );

      then('it exits 0, and says the lockfile changed and how to install', () => {
        expect(result.status).toEqual(0);
        expect(result.stdout).toContain('📦 pnpm-lock.yaml changed.');
        expect(result.stdout).toContain("Run 'pnpm install'");
        expect(result.stderr).toEqual('');
      });

      then('the words a human reads are pinned', () => {
        expect(result.stdout).toMatchSnapshot();
      });
    });
  });

  given('[case2] the last commit changed no lockfile', () => {
    when('[t0] the reminder runs', () => {
      const result = useThen('it is quiet', async () =>
        runReminderAfter({
          slug: 'check-lockfile-unchanged',
          commits: [
            { files: { 'pnpm-lock.yaml': 'lockfileVersion: 9\n' } },
            { files: { 'lessons.md': '# sandpine lessons\n' } },
          ],
        }),
      );

      then('it exits 0 and says naught', () => {
        expect(result).toEqual({ status: 0, stdout: '', stderr: '' });
      });
    });
  });

  given('[case3] a fresh clone, with no prior HEAD in its reflog', () => {
    when('[t0] a lockfile is present', () => {
      const result = useThen('it reminds', async () =>
        runReminderAfter({
          slug: 'check-lockfile-no-prior',
          commits: [{ files: { 'pnpm-lock.yaml': 'lockfileVersion: 9\n' } }],
          viaClone: true,
        }),
      );

      then('it exits 0, and says the lockfile may have changed, and why', () => {
        expect(result.stderr).toEqual('');
        expect(result.status).toEqual(0);
        expect(result.stdout).toContain(
          '📦 pnpm-lock.yaml may have changed (no prior HEAD in the reflog to compare)',
        );
      });

      then('the words a human reads are pinned', () => {
        expect(result.stdout).toMatchSnapshot();
      });
    });
  });

  given('[case4] a dir that is not a git repo', () => {
    when('[t0] the reminder runs', () => {
      const result = useThen('it fails', async () =>
        runReminderAfter({
          slug: 'check-lockfile-not-a-repo',
          commits: [],
          inRepo: false,
        }),
      );

      then('it exits 1, a malfunction, never a quiet pass', () => {
        expect(result.status).toEqual(1);
        expect(result.stderr).toContain(
          '💥 MalfunctionError: git could not read the reflog for the prior HEAD',
        );
      });

      then("git's own words sit above the header, as the header says", () => {
        const [lineGit] = result.stderr.split('\n');
        expect(lineGit).toContain('fatal:');
      });

      then('the words a human reads are pinned', () => {
        expect(asMaskedGitLines({ text: result.stderr })).toMatchSnapshot();
      });
    });
  });

  given('[case5] a repo whose prior HEAD tree object is lost', () => {
    when('[t0] the reminder runs', () => {
      const result = useThen('it fails', async () =>
        runReminderAfter({
          slug: 'check-lockfile-tree-lost',
          commits: [
            { files: { 'pnpm-lock.yaml': 'lockfileVersion: 9\n' } },
            { files: { 'lessons.md': '# sandpine lessons\n' } },
          ],
          priorTreeLost: true,
        }),
      );

      then('it exits 1, a malfunction, never a quiet pass', () => {
        expect(result.status).toEqual(1);
        expect(result.stdout).toEqual('');
        expect(result.stderr).toContain(
          '💥 MalfunctionError: git could not list the files changed since the prior HEAD',
        );
      });

      then("git's own words sit above the header, as the header says", () => {
        const [lineGit] = result.stderr.split('\n');
        expect(lineGit).toContain('fatal:');
      });

      then('the words a human reads are pinned', () => {
        expect(asMaskedGitLines({ text: result.stderr })).toMatchSnapshot();
      });
    });
  });
});
