import { execSync, spawnSync } from 'child_process';
import fs from 'fs';
import path from 'path';
import { genTempDir, given, then, useThen, when } from 'test-fns';

/**
 * .what = a fake key of each shape, built at run time
 * .why = the source file is itself staged and scanned by this gate, so it must carry no key shape
 */
const KEY_AWS = ['AKIA', 'Q'.repeat(16)].join('');
const KEY_INSIDE_A_WORD = ['di', 'sk-', 'a'.repeat(24)].join('');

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
 * .what = mask each line git itself printed, keep the gate's own lines (its header and its tree)
 * .why = git's words vary by version and name a blob sha; the gate's words are the contract
 */
const asMaskedGitLines = (input: { text: string }): string =>
  input.text
    .split('\n')
    .flatMap((line) => [
      line.startsWith('💥') || /^ +[├└│]/.test(line) || line === ''
        ? line
        : '<a line from git>',
    ])
    .join('\n');

/**
 * .what = one sample per key shape the gate declares, each built at run time
 * .why = a typo in any one shape's regex lets a real key of that shape through a green suite
 */
const SAMPLES_BY_SHAPE = [
  { shape: 'aws access key id', sample: KEY_AWS },
  { shape: 'private key block', sample: ['-----BEGIN RSA PRIV', 'ATE KEY-----'].join('') },
  { shape: 'github token', sample: ['gh', 'p_', 'b'.repeat(36)].join('') },
  { shape: 'anthropic key', sample: ['sk-', 'ant-', 'c'.repeat(24)].join('') },
  { shape: 'openai-style key', sample: ['sk-', 'proj-', 'd'.repeat(24)].join('') },
  { shape: 'xai key', sample: ['xa', 'i-', 'e'.repeat(24)].join('') },
  { shape: 'fireworks key', sample: ['f', 'w_', 'f'.repeat(24)].join('') },
  { shape: 'slack token', sample: ['xo', 'xb-', 'g'.repeat(16)].join('') },
  { shape: 'stripe secret key', sample: ['sk', '_live_', 'h'.repeat(20)].join('') },
];

describe('check.secrets', () => {
  given('[case0] a staged file with a sample of each declared key shape', () => {
    SAMPLES_BY_SHAPE.forEach(({ shape, sample }) => {
      when(`[t0] the sample is a ${shape}`, () => {
        const result = useThen('it halts', async () =>
          runGateOnStaged({
            slug: `check-secrets-shape-${shape.replace(/[^a-z]+/g, '-')}`,
            file: 'lessons.env',
            content: `# sandpine lessons\nKEY=${sample}\n`,
          }),
        );

        then('it exits 2 and names that shape, never the key', () => {
          expect(result.status).toEqual(2);
          expect(result.stderr).toContain(`├─ shape: ${shape}\n`);
          expect(result.stderr).not.toContain(sample);
        });

        then('the words a human reads are pinned', () => {
          expect(result.stderr).toMatchSnapshot();
        });
      });
    });
  });

  given('[case1] a staged file that carries an aws access key id', () => {
    when('[t0] the gate runs', () => {
      const result = useThen('it halts', async () =>
        runGateOnStaged({
          slug: 'check-secrets-aws',
          file: 'lessons.env',
          content: `# sandpine lessons\n\nSURF_KEY=${KEY_AWS}\n`,
        }),
      );

      then('it exits 2, a constraint', () => {
        expect(result.status).toEqual(2);
      });

      then('it names the class, the shape, the file, and the line, on stderr', () => {
        expect(result.stderr).toContain('✋ ConstraintError: a secret key shape is staged');
        expect(result.stderr).toContain('├─ shape: aws access key id\n');
        expect(result.stderr).toContain('├─ file: lessons.env:3\n');
        expect(result.stdout).toEqual('');
      });

      then('it never echoes the key', () => {
        expect(result.stderr).not.toContain(KEY_AWS);
      });

      then('the words a human reads are pinned', () => {
        expect(result.stderr).toMatchSnapshot();
      });
    });
  });

  given('[case2] a staged file with no key shape', () => {
    when('[t0] the gate runs', () => {
      const result = useThen('it passes', async () =>
        runGateOnStaged({
          slug: 'check-secrets-clean',
          file: 'lessons.md',
          content: '# sandpine lessons\n\nwax the longboards before the dawn lesson\n',
        }),
      );

      then('it exits 0 and says naught', () => {
        expect(result).toEqual({ status: 0, stdout: '', stderr: '' });
      });
    });
  });

  given('[case3] a staged file whose vendor prefix sits inside a longer word', () => {
    when('[t0] the gate runs', () => {
      const result = useThen('it passes', async () =>
        runGateOnStaged({
          slug: 'check-secrets-word-edge',
          file: 'lessons.md',
          content: `# sandpine lessons\n\nmount ${KEY_INSIDE_A_WORD}\n`,
        }),
      );

      then('it exits 0, since a shape starts only at a word edge', () => {
        expect(result).toEqual({ status: 0, stdout: '', stderr: '' });
      });
    });
  });

  given('[case4] a staged file whose blob git cannot read', () => {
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

      then('it names the class and the file, on stderr', () => {
        expect(result.stderr).toContain(
          '💥 MalfunctionError: check.secrets could not read the staged blob',
        );
        expect(result.stderr).toContain('├─ file: lessons.md\n');
        expect(result.stdout).toEqual('');
      });

      then('the words a human reads are pinned', () => {
        expect(asMaskedGitLines({ text: result.stderr })).toMatchSnapshot();
      });
    });
  });
});
