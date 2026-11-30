import { execSync, spawnSync } from 'child_process';
import fs from 'fs';
import path from 'path';
import { genTempDir, given, then, useThen, when } from 'test-fns';

/**
 * .what = stage a package.json in a fresh git repo, then run this repo's real yalc gate
 * .why = the gate reads the index, so the staged blob is the input. with no
 *        `node_modules/.bin/yalc`, the `yalc check` leg is skipped and the staged read is what
 *        runs; a `yalcBin` body puts a stand-in there, so the leg runs with a known answer
 */
const runGateOnStaged = (input: {
  slug: string;
  packageJsonStaged: string;
  packageJsonOnDisk?: string;
  yalcBin?: string;
  git?: boolean;
  before?: (args: { cwd: string }) => void;
}): { status: number | null; stdout: string; stderr: string } => {
  const cwd = genTempDir({ slug: input.slug, git: input.git ?? true });
  fs.writeFileSync(path.join(cwd, 'package.json'), input.packageJsonStaged);
  if (input.git ?? true) execSync('git add package.json', { cwd });
  input.before?.({ cwd });
  if (input.packageJsonOnDisk !== undefined)
    fs.writeFileSync(path.join(cwd, 'package.json'), input.packageJsonOnDisk);
  if (input.yalcBin !== undefined) {
    const dirBin = path.join(cwd, 'node_modules', '.bin');
    fs.mkdirSync(dirBin, { recursive: true });
    fs.writeFileSync(path.join(dirBin, 'yalc'), input.yalcBin);
    fs.chmodSync(path.join(dirBin, 'yalc'), 0o755);
  }
  const run = spawnSync('bash', [path.join(__dirname, 'check.yalc.sh')], {
    cwd,
  });
  return {
    status: run.status,
    stdout: run.stdout.toString('utf-8'),
    stderr: run.stderr.toString('utf-8'),
  };
};

const PACKAGE_CLEAN = JSON.stringify(
  { name: 'svc-lessons', dependencies: { 'domain-objects': '0.31.0' } },
  null,
  2,
);
const PACKAGE_YALC = JSON.stringify(
  {
    name: 'svc-lessons',
    dependencies: { 'domain-objects': 'file:.yalc/domain-objects' },
  },
  null,
  2,
);

describe('check.yalc', () => {
  given('[case1] a staged package.json with a yalc link', () => {
    when('[t0] the gate runs', () => {
      const result = useThen('it halts', async () =>
        runGateOnStaged({
          slug: 'check-yalc-staged',
          packageJsonStaged: PACKAGE_YALC,
        }),
      );

      then('it exits 2, a constraint', () => {
        expect(result.status).toEqual(2);
        expect(result.stdout).toEqual('');
      });

      then('it names the class, the link it found, and the fix', () => {
        expect(result.stderr).toContain(
          '✋ ConstraintError: the staged package.json has yalc references',
        );
        expect(result.stderr).toContain(
          'found: "domain-objects": "file:.yalc/domain-objects"',
        );
        expect(result.stderr).toContain('fix: npx yalc remove --all');
      });

      then('the words a human reads are pinned', () => {
        expect(result.stderr).toMatchSnapshot();
      });
    });

    when('[t1] the link is a link: spec, not a file: spec', () => {
      const result = useThen('it halts the same', async () =>
        runGateOnStaged({
          slug: 'check-yalc-link-spec',
          packageJsonStaged: JSON.stringify(
            {
              name: 'svc-lessons',
              dependencies: { 'domain-objects': 'link:.yalc/domain-objects' },
            },
            null,
            2,
          ),
        }),
      );

      then('it exits 2, and quotes the link: spec it found', () => {
        expect(result.status).toEqual(2);
        expect(result.stderr).toContain(
          'found: "domain-objects": "link:.yalc/domain-objects"',
        );
      });
    });

    when('[t2] the link is removed on disk, but still staged', () => {
      const result = useThen('it still halts: the index is what commits', async () =>
        runGateOnStaged({
          slug: 'check-yalc-staged-not-disk',
          packageJsonStaged: PACKAGE_YALC,
          packageJsonOnDisk: PACKAGE_CLEAN,
        }),
      );

      then('it exits 2, a constraint', () => {
        expect(result.status).toEqual(2);
        expect(result.stderr).toContain('the staged package.json has yalc references');
      });
    });
  });

  given('[case2] a staged package.json with no yalc link', () => {
    when('[t0] the gate runs', () => {
      const result = useThen('it passes', async () =>
        runGateOnStaged({
          slug: 'check-yalc-clean',
          packageJsonStaged: PACKAGE_CLEAN,
        }),
      );

      then('it exits 0, silent', () => {
        expect(result.status).toEqual(0);
        expect(result.stderr).toEqual('');
        expect(result.stdout).toEqual('');
      });
    });

    when('[t1] an installed yalc finds a link on disk the index does not have', () => {
      const result = useThen('it halts', async () =>
        runGateOnStaged({
          slug: 'check-yalc-check-found',
          packageJsonStaged: PACKAGE_CLEAN,
          yalcBin:
            '#!/bin/sh\necho "Yalc dependencies found: [ \'domain-objects\' ]"\nexit 1\n',
        }),
      );

      then('it exits 2, a constraint, and quotes what yalc said', () => {
        expect(result.status).toEqual(2);
        expect(result.stderr).toContain(
          '✋ ConstraintError: package.json has yalc references',
        );
        expect(result.stderr).toContain('yalc said: Yalc dependencies found');
      });

      then('the words a human reads are pinned', () => {
        expect(result.stderr).toMatchSnapshot();
      });
    });

    when('[t2] an installed yalc crashes', () => {
      const result = useThen('it fails loud, never as clean', async () =>
        runGateOnStaged({
          slug: 'check-yalc-check-crash',
          packageJsonStaged: PACKAGE_CLEAN,
          yalcBin: '#!/bin/sh\necho "TypeError: cannot read yalc.lock"\nexit 3\n',
        }),
      );

      then('it exits 1, a malfunction, with the exit code and the output', () => {
        expect(result.status).toEqual(1);
        expect(result.stderr).toContain(
          '💥 MalfunctionError: yalc check failed, so yalc references cannot be ruled out',
        );
        expect(result.stderr).toContain('exit: 3');
        expect(result.stderr).toContain('TypeError: cannot read yalc.lock');
      });

      then('the words a human reads are pinned', () => {
        expect(result.stderr).toMatchSnapshot();
      });
    });

    when('[t3] an installed yalc finds naught', () => {
      const result = useThen('it passes', async () =>
        runGateOnStaged({
          slug: 'check-yalc-check-clean',
          packageJsonStaged: PACKAGE_CLEAN,
          yalcBin: '#!/bin/sh\nexit 0\n',
        }),
      );

      then('it exits 0, silent', () => {
        expect(result.status).toEqual(0);
        expect(result.stderr).toEqual('');
      });
    });
  });

  given('[case3] a git read that faults', () => {
    when('[t0] the dir is not a repo, so the index cannot be read', () => {
      const result = useThen('it fails loud, never as clean', async () =>
        runGateOnStaged({
          slug: 'check-yalc-no-repo',
          packageJsonStaged: PACKAGE_CLEAN,
          git: false,
        }),
      );

      then('it exits 1, a malfunction that names the index', () => {
        expect(result.status).toEqual(1);
        expect(result.stderr).toContain('💥 MalfunctionError:');
        expect(result.stderr).toContain('the index');
      });

      then('the words a human reads are pinned, git own lines masked', () => {
        expect(
          result.stderr.replace(/^(fatal|error):.*$/gm, '<a line from git>'),
        ).toMatchSnapshot();
      });
    });

    when('[t1] the staged blob of package.json is gone', () => {
      const result = useThen('it fails loud, never as clean', async () =>
        runGateOnStaged({
          slug: 'check-yalc-blob-gone',
          packageJsonStaged: PACKAGE_CLEAN,
          before: ({ cwd }) => {
            // drop the staged blob's object, so git show cannot read it
            const sha = execSync('git rev-parse :package.json', { cwd })
              .toString('utf-8')
              .trim();
            fs.rmSync(
              path.join(cwd, '.git', 'objects', sha.slice(0, 2), sha.slice(2)),
            );
          },
        }),
      );

      then('it exits 1, a malfunction that names the staged package.json', () => {
        expect(result.status).toEqual(1);
        expect(result.stderr).toContain('💥 MalfunctionError:');
        expect(result.stderr).toContain('the staged package.json');
      });

      then('the words a human reads are pinned, git own lines masked', () => {
        expect(
          result.stderr.replace(/^(fatal|error):.*$/gm, '<a line from git>'),
        ).toMatchSnapshot();
      });
    });
  });
});
