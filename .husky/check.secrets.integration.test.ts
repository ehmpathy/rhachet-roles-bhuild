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
}): { status: number | null; stdout: string; stderr: string } => {
  const cwd = genTempDir({ slug: input.slug, git: true });
  fs.writeFileSync(path.join(cwd, input.file), input.content);
  execSync(`git add ${input.file}`, { cwd });
  const run = spawnSync('bash', [path.join(__dirname, 'check.secrets.sh')], {
    cwd,
  });
  return {
    status: run.status,
    stdout: run.stdout.toString('utf-8'),
    stderr: run.stderr.toString('utf-8'),
  };
};

/**
 * .what = the example key aws prints in its own docs, joined at run time
 * .why = a key shape written whole would halt the commit of this very file
 */
const KEY_FAKE = ['AKIA', 'IOSFODNN7EXAMPLE'].join('');

describe('check.secrets', () => {
  given('[case1] a staged file that has a key shape in it', () => {
    when('[t0] the gate runs', () => {
      const result = useThen('it halts', async () =>
        runGateOnStaged({
          slug: 'check-secrets-key',
          file: 'lessons.md',
          content: `# sandpine lessons\n\nupload the photos with ${KEY_FAKE}\n`,
        }),
      );

      then('it exits 2, a constraint', () => {
        expect(result.status).toEqual(2);
      });

      then('it names the shape, the file, and the line, on stderr', () => {
        expect(result.stderr).toContain('✋ ConstraintError:');
        expect(result.stderr).toContain('shape: aws access key id');
        expect(result.stderr).toContain('lessons.md:3');
        expect(result.stdout).toEqual('');
      });

      then('it never prints the key', () => {
        expect(result.stderr).not.toContain(KEY_FAKE);
      });

      then('the words a human reads are pinned', () => {
        expect(result.stderr).toMatchSnapshot();
      });
    });
  });

  given('[case2] a staged file that only speaks of keys', () => {
    when('[t0] the gate runs', () => {
      const result = useThen('it passes', async () =>
        runGateOnStaged({
          slug: 'check-secrets-prose',
          file: 'lessons.md',
          content:
            '# sandpine lessons\n\nthe board locker key hangs by the desk\n',
        }),
      );

      then('it exits 0 and says naught', () => {
        expect(result).toEqual({ status: 0, stdout: '', stderr: '' });
      });
    });
  });
});
