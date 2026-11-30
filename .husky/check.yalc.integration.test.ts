import { execSync, spawnSync } from 'child_process';
import fs from 'fs';
import path from 'path';
import { genTempDir, given, then, useThen, when } from 'test-fns';

/**
 * .what = stage a package.json in a fresh git repo, then run this repo's real yalc gate
 * .why = the gate reads the index, so the staged blob is the input; the temp repo has no
 *        node_modules, so the `yalc check` leg is skipped and the staged read is what runs
 */
const runGateOnStaged = (input: {
  slug: string;
  packageJsonStaged: string;
  packageJsonOnDisk?: string;
}): { status: number | null; stdout: string; stderr: string } => {
  const cwd = genTempDir({ slug: input.slug, git: true });
  fs.writeFileSync(path.join(cwd, 'package.json'), input.packageJsonStaged);
  execSync('git add package.json', { cwd });
  if (input.packageJsonOnDisk !== undefined)
    fs.writeFileSync(path.join(cwd, 'package.json'), input.packageJsonOnDisk);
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

    when('[t1] the link is removed on disk, but still staged', () => {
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
  });
});
