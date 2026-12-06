import { execSync, spawnSync } from 'child_process';
import fs from 'fs';
import path from 'path';
import { genTempDir, given, then, useThen, when } from 'test-fns';

/**
 * .what = stage one file in a fresh git repo, then run this repo's real secrets gate on it
 * .why = the gate is what a human meets at commit; its exit code and its words are the contract
 */
const runGateOnStaged = (input: {
  slug: string;
  file: string;
  content: string;
}): { cwd: string; status: number | null; stdout: string; stderr: string } => {
  const cwd = genTempDir({ slug: input.slug, git: true });
  fs.writeFileSync(path.join(cwd, input.file), input.content);
  execSync(`git add ${input.file}`, { cwd });
  const run = spawnSync('bash', [path.join(__dirname, 'check.secrets.sh')], {
    cwd,
  });
  return {
    cwd,
    status: run.status,
    stdout: run.stdout.toString('utf-8'),
    stderr: run.stderr.toString('utf-8'),
  };
};

/**
 * .what = mask the temp dir path in the gate's words
 * .why = the temp dir differs per run; the snapshot must not
 */
const asMaskedDir = (input: { text: string; cwd: string }): string =>
  input.text.split(input.cwd).join('<tempdir>');

/**
 * .what = a fake github-shaped token, built by concatenation
 * .why = this file must never carry a literal key shape, or the gate would halt its own commit
 */
const genFakeToken = (): string => ['gh', 'p_', 'x'.repeat(36)].join('');

describe('check.secrets', () => {
  given('[case1] a staged file with no key shape', () => {
    when('[t0] the gate runs', () => {
      const result = useThen('it passes', async () =>
        runGateOnStaged({
          slug: 'check-secrets-clean',
          file: 'lessons.md',
          content: '# sandpine lessons\n\nbert books a lesson on friday\n',
        }),
      );

      then('it exits 0 and says naught', () => {
        expect(result.status).toEqual(0);
        expect(result.stdout).toEqual('');
        expect(result.stderr).toEqual('');
      });
    });
  });

  given('[case2] a staged file that carries a key shape', () => {
    when('[t0] the gate runs', () => {
      const result = useThen('it halts', async () =>
        runGateOnStaged({
          slug: 'check-secrets-key',
          file: 'notes.md',
          content: `# sandpine notes\n\ntoken: ${genFakeToken()}\n`,
        }),
      );

      then('it exits 2, a constraint', () => {
        expect(result.status).not.toEqual(0);
        expect(result.status).toEqual(2);
      });

      then('it names the class, the shape, and the file and line', () => {
        expect(result.stderr).toContain(
          '✋ ConstraintError: a secret key shape is staged',
        );
        expect(result.stderr).toContain('shape: github token');
        expect(result.stderr).toContain('file: notes.md:3');
      });

      then('it never echoes the key', () => {
        expect(result.stderr).not.toContain(genFakeToken());
        expect(result.stdout).toEqual('');
      });

      then('the words a human reads are pinned', () => {
        expect(
          asMaskedDir({ text: result.stderr, cwd: result.cwd }),
        ).toMatchSnapshot();
      });
    });
  });

  // the grep-fault branch (grep exit 2) is not covered: no fixed regex in the gate can fault,
  // so it needs a tampered grep on PATH, which is a stand-in, not a real fault
});
