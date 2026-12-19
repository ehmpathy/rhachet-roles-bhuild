import { execSync, spawnSync } from 'child_process';
import fs from 'fs';
import path from 'path';
import { genTempDir, given, then, useThen, when } from 'test-fns';

/**
 * .what = stage a package.json in a fresh git repo, optionally with a stand-in yalc, then run
 *         this repo's real yalc gate
 * .why = the gate is what a human meets at commit; its exit code and its words are the contract
 * .note = the gate is the husky practice's own copy (declapract-typescript-ehmpathy); the
 *         stand-in yalc is a shell file at ./node_modules/.bin/yalc, the path the gate reads
 */
const runGateOnStaged = (input: {
  slug: string;
  packageJson: Record<string, unknown> | null;
  yalc?: { stdout: string; exit: number };
}): { status: number | null; stdout: string; stderr: string } => {
  const cwd = genTempDir({ slug: input.slug, git: true });
  if (input.packageJson) {
    fs.writeFileSync(
      path.join(cwd, 'package.json'),
      JSON.stringify(input.packageJson, null, 2),
    );
    execSync('git add package.json', { cwd });
  }
  if (input.yalc) {
    const dirBin = path.join(cwd, 'node_modules', '.bin');
    fs.mkdirSync(dirBin, { recursive: true });
    fs.writeFileSync(
      path.join(dirBin, 'yalc'),
      `#!/bin/bash\necho '${input.yalc.stdout}'\nexit ${input.yalc.exit}\n`,
    );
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

describe('check.yalc', () => {
  given('[case1] a staged package.json with a yalc spec', () => {
    when('[t0] the gate runs', () => {
      const result = useThen('it halts', async () =>
        runGateOnStaged({
          slug: 'check-yalc-staged-spec',
          packageJson: {
            name: 'svc-lessons',
            dependencies: { 'surf-forecast': 'file:.yalc/surf-forecast' },
          },
        }),
      );

      then('it exits 2, a constraint, and names the spec it found', () => {
        expect(result.status).toEqual(2);
        expect(result.stderr).toContain(
          '✋ ConstraintError: the staged package.json has yalc references',
        );
        expect(result.stderr).toContain(
          'found: "surf-forecast": "file:.yalc/surf-forecast"',
        );
        expect(result.stderr).toContain(
          'fix: npx yalc remove --all && git add package.json',
        );
      });

      then('the words a human reads are pinned', () => {
        expect(result.stderr).toMatchSnapshot();
      });
    });
  });

  given('[case2] a staged package.json with no yalc spec, and no yalc installed', () => {
    when('[t0] the gate runs', () => {
      const result = useThen('it passes', async () =>
        runGateOnStaged({
          slug: 'check-yalc-clean',
          packageJson: {
            name: 'svc-lessons',
            dependencies: { 'surf-forecast': '1.2.3' },
          },
        }),
      );

      then('it exits 0 and says naught', () => {
        expect(result).toEqual({ status: 0, stdout: '', stderr: '' });
      });
    });
  });

  given('[case3] no package.json in the index', () => {
    when('[t0] the gate runs', () => {
      const result = useThen('it passes', async () =>
        runGateOnStaged({ slug: 'check-yalc-none', packageJson: null }),
      );

      then('it exits 0 and says naught', () => {
        expect(result).toEqual({ status: 0, stdout: '', stderr: '' });
      });
    });
  });

  given('[case4] yalc installed, and yalc check finds references', () => {
    when('[t0] the gate runs', () => {
      const result = useThen('it halts', async () =>
        runGateOnStaged({
          slug: 'check-yalc-check-found',
          packageJson: { name: 'svc-lessons', dependencies: {} },
          yalc: { stdout: 'Yalc dependencies found: surf-forecast', exit: 1 },
        }),
      );

      then('it exits 2, a constraint, and quotes what yalc said', () => {
        expect(result.status).toEqual(2);
        expect(result.stderr).toContain(
          '✋ ConstraintError: package.json has yalc references',
        );
        expect(result.stderr).toContain(
          'yalc said: Yalc dependencies found: surf-forecast',
        );
      });

      then('the words a human reads are pinned', () => {
        expect(result.stderr).toMatchSnapshot();
      });
    });
  });

  given('[case5] yalc installed, and yalc check crashes', () => {
    when('[t0] the gate runs', () => {
      const result = useThen('it fails', async () =>
        runGateOnStaged({
          slug: 'check-yalc-check-crash',
          packageJson: { name: 'svc-lessons', dependencies: {} },
          yalc: { stdout: 'cannot find module', exit: 3 },
        }),
      );

      then('it exits 1, a malfunction, never a pass', () => {
        expect(result.status).toEqual(1);
        expect(result.stderr).toContain(
          '💥 MalfunctionError: yalc check failed, so yalc references cannot be ruled out',
        );
        expect(result.stderr).toContain('exit: 3');
      });

      then('the words a human reads are pinned', () => {
        expect(result.stderr).toMatchSnapshot();
      });
    });
  });

  given('[case6] yalc installed, and yalc check passes', () => {
    when('[t0] the gate runs', () => {
      const result = useThen('it passes', async () =>
        runGateOnStaged({
          slug: 'check-yalc-check-clean',
          packageJson: { name: 'svc-lessons', dependencies: {} },
          yalc: { stdout: '', exit: 0 },
        }),
      );

      then('it exits 0 and says naught', () => {
        expect(result).toEqual({ status: 0, stdout: '', stderr: '' });
      });
    });
  });
});
