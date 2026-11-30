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
  before?: (args: { cwd: string }) => void;
}): { status: number | null; stdout: string; stderr: string } => {
  const cwd = genTempDir({ slug: input.slug, git: true });
  fs.writeFileSync(path.join(cwd, input.file), input.content);
  execSync(`git add ${input.file}`, { cwd });
  input.before?.({ cwd });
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
 * .what = fake key shapes, built from parts at run time
 * .why = a key shape written whole in this file would halt this repo's own commit of it
 */
const KEY_AWS = ['AKIA', 'IOSFODNN7EXAMPLE'].join('');
const KEY_ANTHROPIC = ['sk-', 'ant-', 'api03-surfschoolfakekey0000'].join('');
const KEY_GITHUB = ['ghp_', 'a'.repeat(36)].join('');

const HALT_CASES = [
  {
    description: 'an aws access key id',
    content: `# sandpine boards\n\naws_key = ${KEY_AWS}\n`,
    key: KEY_AWS,
    expect: { shape: 'aws access key id', at: 'lessons.md:3' },
  },
  {
    description:
      'an anthropic key, named as anthropic, never as the wider openai-style shape',
    content: `ANTHROPIC_API_KEY=${KEY_ANTHROPIC}\n`,
    key: KEY_ANTHROPIC,
    expect: { shape: 'anthropic key', at: 'lessons.md:1' },
  },
  {
    description: 'a github token',
    content: `# tide notes\ntoken: ${KEY_GITHUB}\n`,
    key: KEY_GITHUB,
    expect: { shape: 'github token', at: 'lessons.md:2' },
  },
];

describe('check.secrets', () => {
  given('[case1] a staged file that has a key shape', () => {
    HALT_CASES.forEach((thisCase, index) =>
      when(`[t${index}] ${thisCase.description} is staged`, () => {
        const result = useThen('the gate halts', async () =>
          runGateOnStaged({
            slug: `check-secrets-halt-${index}`,
            file: 'lessons.md',
            content: thisCase.content,
          }),
        );

        then('it exits 2, a constraint', () => {
          expect(result.status).toEqual(2);
          expect(result.stdout).toEqual('');
        });

        then('it names the class, the shape, and the file:line, on stderr', () => {
          expect(result.stderr).toContain(
            '✋ ConstraintError: a secret key shape is staged',
          );
          expect(result.stderr).toContain(`shape: ${thisCase.expect.shape}`);
          expect(result.stderr).toContain(`file: ${thisCase.expect.at}`);
        });

        then('it never echoes the key itself', () => {
          expect(result.stderr).not.toContain(thisCase.key);
        });

        then('the words a human reads are pinned', () => {
          expect(result.stderr).toMatchSnapshot();
        });
      }),
    );
  });

  given('[case2] a staged file with no key shape', () => {
    when('[t0] a vendor prefix sits inside a longer word', () => {
      const result = useThen('the gate passes', async () =>
        runGateOnStaged({
          slug: 'check-secrets-edge',
          file: 'lessons.md',
          content:
            '# sandpine notes\n\nthe disk-abcdefghijklmnopqrstuvwxyz0123 label is a volume, not a key\n',
        }),
      );

      then('it exits 0, silent', () => {
        expect(result.status).toEqual(0);
        expect(result.stderr).toEqual('');
        expect(result.stdout).toEqual('');
      });
    });

    when('[t1] plain lesson notes', () => {
      const result = useThen('the gate passes', async () =>
        runGateOnStaged({
          slug: 'check-secrets-clean',
          file: 'lessons.md',
          content: '# sandpine lessons\n\nwax the longboards before the 9am group\n',
        }),
      );

      then('it exits 0, silent', () => {
        expect(result.status).toEqual(0);
        expect(result.stderr).toEqual('');
      });
    });
  });

  given('[case3] a staged file whose blob git cannot read', () => {
    when('[t0] the gate runs', () => {
      const result = useThen('it fails', async () =>
        runGateOnStaged({
          slug: 'check-secrets-unreadable',
          file: 'lessons.md',
          content: '# sandpine lessons\n',
          before: ({ cwd }) => {
            // drop the staged blob's object, so git show cannot read it
            const sha = execSync('git rev-parse :lessons.md', { cwd })
              .toString('utf-8')
              .trim();
            fs.rmSync(
              path.join(cwd, '.git', 'objects', sha.slice(0, 2), sha.slice(2)),
            );
          },
        }),
      );

      then('it exits 1, a malfunction, never a clean pass', () => {
        expect(result.status).toEqual(1);
      });

      then('it names the class, the step, the file, and the fix', () => {
        expect(result.stderr).toContain(
          '💥 MalfunctionError: check.secrets could not read the staged blob',
        );
        expect(result.stderr).toContain('file: lessons.md');
        expect(result.stderr).toContain('fix: repair git');
      });

      then('the words a human reads are pinned, git own lines masked', () => {
        expect(
          result.stderr.replace(/^(fatal|error):.*$/gm, '<a line from git>'),
        ).toMatchSnapshot();
      });
    });
  });
});
