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
  content: string | Buffer;
  before?: (args: { cwd: string }) => void;
  grepBin?: string;
}): { status: number | null; stdout: string; stderr: string } => {
  const cwd = genTempDir({ slug: input.slug, git: true });
  fs.writeFileSync(path.join(cwd, input.file), input.content);
  execSync(`git add ${input.file}`, { cwd });
  input.before?.({ cwd });
  return runGate({ cwd, grepBin: input.grepBin });
};

/**
 * .what = run the gate in a dir; a `grepBin` body puts a stand-in grep first on PATH
 * .why = a grep fault (exit 2) is the one scan failure the gate must report as a malfunction
 */
const runGate = (input: {
  cwd: string;
  grepBin?: string;
}): { status: number | null; stdout: string; stderr: string } => {
  const dirBin = path.join(input.cwd, '.bin-stand-in');
  if (input.grepBin !== undefined) {
    fs.mkdirSync(dirBin, { recursive: true });
    fs.writeFileSync(path.join(dirBin, 'grep'), input.grepBin);
    fs.chmodSync(path.join(dirBin, 'grep'), 0o755);
  }
  const env =
    input.grepBin === undefined
      ? process.env
      : { ...process.env, PATH: `${dirBin}:${process.env.PATH}` };
  const run = spawnSync('bash', [path.join(__dirname, 'check.secrets.sh')], {
    cwd: input.cwd,
    env,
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
const KEY_PRIVATE = ['-----BEGIN ', 'RSA PRIVATE', ' KEY-----'].join('');
const KEY_OPENAI = ['sk-', 'proj-', 'surfschoolfakekey0000'].join('');
const KEY_XAI = ['xai-', 'surfschoolfakekey0000'].join('');
const KEY_FIREWORKS = ['fw_', 'surfschoolfakekey0000'].join('');
const KEY_SLACK = ['xoxb-', '0000-surfschool'].join('');
const KEY_STRIPE = ['sk_', 'live_', 'surfschoolfake00'].join('');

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
  {
    description: 'a private key block',
    content: `# instructor ssh\n${KEY_PRIVATE}\nMIIEfake\n`,
    key: KEY_PRIVATE,
    expect: { shape: 'private key block', at: 'lessons.md:2' },
  },
  {
    description: 'an openai-style key, the wide shape below anthropic',
    content: `OPENAI_API_KEY=${KEY_OPENAI}\n`,
    key: KEY_OPENAI,
    expect: { shape: 'openai-style key', at: 'lessons.md:1' },
  },
  {
    description: 'an xai key',
    content: `XAI_API_KEY=${KEY_XAI}\n`,
    key: KEY_XAI,
    expect: { shape: 'xai key', at: 'lessons.md:1' },
  },
  {
    description: 'a fireworks key',
    content: `FIREWORKS_API_KEY=${KEY_FIREWORKS}\n`,
    key: KEY_FIREWORKS,
    expect: { shape: 'fireworks key', at: 'lessons.md:1' },
  },
  {
    description: 'a slack token',
    content: `# swell alerts\nslack: ${KEY_SLACK}\n`,
    key: KEY_SLACK,
    expect: { shape: 'slack token', at: 'lessons.md:2' },
  },
  {
    description: 'a stripe secret key',
    content: `STRIPE_KEY=${KEY_STRIPE}\n`,
    key: KEY_STRIPE,
    expect: { shape: 'stripe secret key', at: 'lessons.md:1' },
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

  given('[case4] a latin-1 file, which a utf-8 grep would read as binary', () => {
    when('[t0] a key sits in it', () => {
      const result = useThen('the gate still halts: the scan reads bytes', async () =>
        runGateOnStaged({
          slug: 'check-secrets-latin1',
          file: 'lessons.md',
          content: Buffer.concat([
            Buffer.from('# caf'),
            Buffer.from([0xe9]), // é in latin-1, an invalid byte in utf-8
            Buffer.from(` notes\naws_key = ${KEY_AWS}\n`),
          ]),
        }),
      );

      then('it exits 2 and names the aws shape at its line', () => {
        expect(result.status).toEqual(2);
        expect(result.stderr).toContain('shape: aws access key id');
        expect(result.stderr).toContain('file: lessons.md:2');
        expect(result.stderr).not.toContain(KEY_AWS);
      });
    });
  });

  given('[case5] a dir git cannot read as a repo', () => {
    when('[t0] the gate runs', () => {
      const result = useThen('it fails at the list of staged files', async () =>
        runGate({ cwd: genTempDir({ slug: 'check-secrets-no-repo' }) }),
      );

      then('it exits 1, a malfunction that names the list step and git', () => {
        expect(result.status).toEqual(1);
        expect(result.stderr).toContain(
          '💥 MalfunctionError: check.secrets could not list the staged files',
        );
        expect(result.stderr).toContain('fix: repair git');
      });

      then('the gate words are pinned, from its header on', () => {
        // outside a repo, git prints its own usage text above, which differs by git version
        expect(
          result.stderr.slice(result.stderr.indexOf('💥 MalfunctionError:')),
        ).toMatchSnapshot();
      });
    });
  });

  given('[case6] a grep that faults mid scan', () => {
    when('[t0] the gate runs', () => {
      const result = useThen('it fails loud, never as clean', async () =>
        runGateOnStaged({
          slug: 'check-secrets-grep-fault',
          file: 'lessons.md',
          content: '# sandpine lessons\n',
          grepBin: '#!/bin/sh\necho "grep: bad regex" >&2\nexit 2\n',
        }),
      );

      then('it exits 1, a malfunction that names the shape, the file, and grep', () => {
        expect(result.status).toEqual(1);
        expect(result.stderr).toContain(
          '💥 MalfunctionError: check.secrets could not scan for the aws access key id shape',
        );
        expect(result.stderr).toContain('file: lessons.md');
        expect(result.stderr).toContain('fix: repair grep');
      });

      then('the words a human reads are pinned', () => {
        expect(result.stderr).toMatchSnapshot();
      });
    });
  });
});
