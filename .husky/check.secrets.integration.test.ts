import { execSync, spawnSync } from 'child_process';
import fs from 'fs';
import path from 'path';
import { genTempDir, given, then, useThen, when } from 'test-fns';

/**
 * .what = stage one file in a fresh git repo, then run this repo's real secrets gate on it
 * .why = the gate is what a human meets at commit; its exit code and its words are the contract
 * .note = the gate is the husky practice's own copy (declapract-typescript-ehmpathy); these
 *         tests pin that practice's words. each key is built at run time, so this file and its
 *         snapshot never carry a key shape the gate would itself refuse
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
 * .what = mask each line git itself printed, keep the gate's own lines
 * .why = git's words vary by version and name a blob sha; the gate's words are the contract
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

/**
 * .what = one fake key per shape the gate declares, built at run time
 * .why = a literal key in this file would trip the gate on this file's own commit
 */
const KEY_CASES: { shape: string; key: string }[] = [
  { shape: 'aws access key id', key: ['AK', 'IA', 'Q'.repeat(16)].join('') },
  {
    shape: 'private key block',
    key: ['-----BEGIN RSA ', 'PRIVATE KEY-----'].join(''),
  },
  { shape: 'github token', key: ['gh', 'p_', 'a'.repeat(36)].join('') },
  { shape: 'anthropic key', key: ['sk', '-ant-', 'b'.repeat(24)].join('') },
  { shape: 'openai-style key', key: ['sk', '-proj-', 'c'.repeat(24)].join('') },
  { shape: 'xai key', key: ['xa', 'i-', 'd'.repeat(24)].join('') },
  { shape: 'fireworks key', key: ['fw', '_', 'e'.repeat(24)].join('') },
  { shape: 'slack token', key: ['xo', 'xb-', 'f'.repeat(16)].join('') },
  {
    shape: 'stripe secret key',
    key: ['sk', '_live_', 'g'.repeat(20)].join(''),
  },
];

describe('check.secrets', () => {
  given('[case1] a staged file that contains a key, one per shape', () => {
    KEY_CASES.forEach((keyCase, index) => {
      when(`[t${index}] the key is a ${keyCase.shape}`, () => {
        const result = useThen('it halts', async () =>
          runGateOnStaged({
            slug: `check-secrets-shape-${index}`,
            file: 'lessons.md',
            content: `# sandpine lessons\n\nwave report key: ${keyCase.key}\n`,
          }),
        );

        then('it exits 2, a constraint', () => {
          expect(result.status).toEqual(2);
        });

        then('it names the class, the shape, and the file at its line', () => {
          expect(result.stderr).toContain(
            '✋ ConstraintError: a secret key shape is staged',
          );
          expect(result.stderr).toContain(`shape: ${keyCase.shape}`);
          expect(result.stderr).toContain('file: lessons.md:3');
          expect(result.stdout).toEqual('');
        });

        then('it never prints the key, nor the line that carries it', () => {
          expect(result.stderr).not.toContain(keyCase.key);
          expect(result.stderr).not.toContain('wave report key');
        });

        then('the words a human reads are pinned', () => {
          expect(result.stderr).toMatchSnapshot();
        });
      });
    });
  });

  given('[case2] a staged file with no key shape', () => {
    when('[t0] the gate runs', () => {
      const result = useThen('it passes', async () =>
        runGateOnStaged({
          slug: 'check-secrets-clean',
          file: 'lessons.md',
          content: '# sandpine lessons\n\nboard: longboard, wetsuit: 4/3\n',
        }),
      );

      then('it exits 0 and says naught', () => {
        expect(result).toEqual({ status: 0, stdout: '', stderr: '' });
      });
    });
  });

  given('[case3] a vendor prefix inside a longer word', () => {
    when('[t0] the gate runs', () => {
      const result = useThen('it passes', async () =>
        runGateOnStaged({
          slug: 'check-secrets-word-edge',
          file: 'lessons.md',
          content: `# sandpine lessons\n\nta${['sk', '-'].join('')}${'h'.repeat(24)}\n`,
        }),
      );

      then('it exits 0, since a shape starts at a word edge', () => {
        expect(result).toEqual({ status: 0, stdout: '', stderr: '' });
      });
    });
  });

  given('[case4] a staged .ts file that contains a key', () => {
    when('[t0] the gate runs', () => {
      const result = useThen('it halts', async () =>
        runGateOnStaged({
          slug: 'check-secrets-ts',
          file: 'lesson.ts',
          content: `export const apiKey = '${KEY_CASES[2]!.key}';\n`,
        }),
      );

      then('it exits 2: unlike the timestamp gate, no file kind is skipped', () => {
        expect(result.status).toEqual(2);
        expect(result.stderr).toContain('file: lesson.ts:1');
      });
    });
  });

  given('[case5] a staged file whose blob git cannot read', () => {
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

      then('it exits 1, a malfunction', () => {
        expect(result.status).toEqual(1);
      });

      then('it names the class and the file, on stderr', () => {
        expect(result.stderr).toContain(
          '💥 MalfunctionError: check.secrets could not read the staged blob',
        );
        expect(result.stderr).toContain('file: lessons.md');
        expect(result.stdout).toEqual('');
      });

      then('the words a human reads are pinned', () => {
        expect(asMaskedGitLines({ text: result.stderr })).toMatchSnapshot();
      });
    });
  });
});
