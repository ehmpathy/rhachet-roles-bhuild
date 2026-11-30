import { execSync, spawnSync } from 'child_process';
import fs from 'fs';
import path from 'path';
import { genTempDir, given, then, useThen, when } from 'test-fns';

const GIT_AS_BERT = '-c user.name=bert -c user.email=bert@example.com';

/**
 * .what = commit each set of files in turn in a fresh git repo, then run this repo's real
 *         lockfile gate, as post-checkout or post-merge would
 * .why = the gate reads the files changed since the prior HEAD; its words are the contract
 */
const runGateAfterCommits = (input: {
  slug: string;
  commits: { files: Record<string, string> }[];
}): { status: number | null; stdout: string; stderr: string } => {
  const cwd = genTempDir({ slug: input.slug, git: true });
  input.commits.forEach((commit, index) => {
    Object.entries(commit.files).forEach(([name, content]) =>
      fs.writeFileSync(path.join(cwd, name), content),
    );
    execSync('git add -A', { cwd });
    execSync(`git ${GIT_AS_BERT} commit --no-verify -m "lesson ${index}"`, {
      cwd,
    });
  });
  return runGate({ cwd });
};

/**
 * .what = run the gate in a dir
 */
const runGate = (input: {
  cwd: string;
}): { status: number | null; stdout: string; stderr: string } => {
  const run = spawnSync('bash', [path.join(__dirname, 'check.lockfile.sh')], {
    cwd: input.cwd,
  });
  return {
    status: run.status,
    stdout: run.stdout.toString('utf-8'),
    stderr: run.stderr.toString('utf-8'),
  };
};

/**
 * .what = mask each line git itself printed (`fatal:`, `error:`), keep the gate's own lines
 * .why = git's words vary by version; the gate's words are the contract
 */
const asMaskedGitLines = (input: { text: string }): string =>
  input.text.replace(/^(fatal|error):.*$/gm, '<a line from git>');

describe('check.lockfile', () => {
  given('[case1] a checkout whose prior HEAD had an older pnpm-lock.yaml', () => {
    when('[t0] the gate runs', () => {
      const result = useThen('it reminds', async () =>
        runGateAfterCommits({
          slug: 'check-lockfile-changed',
          commits: [
            { files: { 'pnpm-lock.yaml': 'lockfileVersion: 9.0\n' } },
            {
              files: {
                'pnpm-lock.yaml': 'lockfileVersion: 9.0\npackages: {}\n',
              },
            },
          ],
        }),
      );

      then('it exits 0 and names the install to run', () => {
        expect(result.status).toEqual(0);
        expect(result.stdout).toContain(
          "📦 pnpm-lock.yaml changed. Run 'pnpm install'",
        );
        expect(result.stdout).not.toContain('package-lock.json');
      });

      then('the words a human reads are pinned', () => {
        expect(result.stdout).toMatchSnapshot();
      });
    });

    when('[t1] only package-lock.json changed, beside a pnpm-lock.yaml that did not', () => {
      const result = useThen('it reminds of npm alone', async () =>
        runGateAfterCommits({
          slug: 'check-lockfile-changed-npm',
          commits: [
            {
              files: {
                'pnpm-lock.yaml': 'lockfileVersion: 9.0\n',
                'package-lock.json': '{ "lockfileVersion": 3 }\n',
              },
            },
            {
              files: {
                'package-lock.json': '{ "lockfileVersion": 3, "packages": {} }\n',
              },
            },
          ],
        }),
      );

      then('it exits 0, names npm install, and says naught of pnpm', () => {
        expect(result.status).toEqual(0);
        expect(result.stdout).toContain(
          "📦 package-lock.json changed. Run 'npm install'",
        );
        expect(result.stdout).not.toContain('pnpm-lock.yaml');
      });

      then('the words a human reads are pinned', () => {
        expect(result.stdout).toMatchSnapshot();
      });
    });
  });

  given('[case2] a checkout whose prior HEAD had the same lockfile', () => {
    when('[t0] only a lesson note changed', () => {
      const result = useThen('it stays silent', async () =>
        runGateAfterCommits({
          slug: 'check-lockfile-unchanged',
          commits: [
            {
              files: {
                'pnpm-lock.yaml': 'lockfileVersion: 9.0\n',
                'lessons.md': '# lessons\n',
              },
            },
            { files: { 'lessons.md': '# lessons\n\nwax the longboards\n' } },
          ],
        }),
      );

      then('it exits 0 with no reminder', () => {
        expect(result.status).toEqual(0);
        expect(result.stdout).toEqual('');
        expect(result.stderr).toEqual('');
      });
    });
  });

  given('[case3] a fresh clone, with no prior HEAD in the reflog', () => {
    when('[t0] the gate runs', () => {
      const result = useThen('it reminds, and says why it could not compare', async () => {
        // a real clone: its reflog starts at the clone, so HEAD@{1} is absent
        const origin = genTempDir({ slug: 'check-lockfile-fresh-origin', git: true });
        fs.writeFileSync(path.join(origin, 'pnpm-lock.yaml'), 'lockfileVersion: 9.0\n');
        execSync('git add -A', { cwd: origin });
        execSync(`git ${GIT_AS_BERT} commit --no-verify -m "the lock"`, { cwd: origin });
        const parent = genTempDir({ slug: 'check-lockfile-fresh-clone' });
        execSync(`git clone --quiet ${origin} clone`, { cwd: parent });
        return runGate({ cwd: path.join(parent, 'clone') });
      });

      then('it exits 0 and names that the lockfile may have changed', () => {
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

  given('[case4] a dir git cannot read as a repo', () => {
    when('[t0] the gate runs', () => {
      const result = useThen('it fails loud, never as a fresh clone', async () =>
        runGate({ cwd: genTempDir({ slug: 'check-lockfile-no-repo' }) }),
      );

      then('it exits 1, a malfunction', () => {
        expect(result.status).toEqual(1);
      });

      then('it names the read that failed and the command that names the fault', () => {
        expect(result.stderr).toContain(
          '💥 MalfunctionError: check.lockfile could not read the reflog of HEAD',
        );
        expect(result.stderr).toContain('git reflog show HEAD names the fault');
        expect(result.stdout).not.toContain('may have changed');
      });

      then('the words a human reads are pinned, git own lines masked', () => {
        expect(asMaskedGitLines({ text: result.stderr })).toMatchSnapshot();
      });
    });
  });
});
