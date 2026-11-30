import { execSync, spawnSync } from 'child_process';
import fs from 'fs';
import path from 'path';
import { genTempDir, given, then, useThen, when } from 'test-fns';

/**
 * .what = shape a fresh git repo, then run this repo's real yalc gate in it
 * .why = the gate is what a human meets at commit; its exit code and its words are the contract
 */
const runGateIn = (input: {
  slug: string;
  packageJson: Record<string, unknown> | null;
  yalc: { exit: number; output: string } | null;
}): { status: number | null; stdout: string; stderr: string } => {
  const cwd = genTempDir({ slug: input.slug, git: true });

  // stage the package.json the commit would carry, if any
  if (input.packageJson) {
    fs.writeFileSync(
      path.join(cwd, 'package.json'),
      JSON.stringify(input.packageJson, null, 2),
    );
    execSync('git add package.json', { cwd });
  }

  /**
   * .mock = yalc, as ./node_modules/.bin/yalc
   * .why = the gate splits a `yalc check` exit 1 by its printed words; only a broken yalc
   *        reaches the crash branch, so a stub that prints the words is the one way to reach both
   * .real = the staged-spec read above it needs no yalc, and its cases run with none installed
   */
  if (input.yalc) {
    const dirBin = path.join(cwd, 'node_modules', '.bin');
    fs.mkdirSync(dirBin, { recursive: true });
    fs.writeFileSync(
      path.join(dirBin, 'yalc'),
      [
        '#!/usr/bin/env bash',
        `printf '%s\\n' '${input.yalc.output}'`,
        `exit ${input.yalc.exit}`,
        '',
      ].join('\n'),
    );
    fs.chmodSync(path.join(dirBin, 'yalc'), 0o755);
  }

  const run = spawnSync('bash', [path.join(__dirname, 'check.yalc.sh')], { cwd });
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
        runGateIn({
          slug: 'check-yalc-staged-spec',
          packageJson: {
            name: 'sandpine-lessons',
            dependencies: { 'surf-forecast': 'file:.yalc/surf-forecast' },
          },
          yalc: null,
        }),
      );

      then('it exits 2, a constraint', () => {
        expect(result.status).toEqual(2);
      });

      then('it names each spec it found, and the fix', () => {
        expect(result.stderr).toContain(
          '✋ ConstraintError: the staged package.json has yalc references',
        );
        expect(result.stderr).toContain(
          '├─ found: "surf-forecast": "file:.yalc/surf-forecast"',
        );
        expect(result.stderr).toContain(
          '└─ fix: npx yalc remove --all && git add package.json',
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
        runGateIn({
          slug: 'check-yalc-clean',
          packageJson: {
            name: 'sandpine-lessons',
            dependencies: { 'surf-forecast': '1.2.3' },
          },
          yalc: null,
        }),
      );

      then('it exits 0 and says naught', () => {
        expect(result).toEqual({ status: 0, stdout: '', stderr: '' });
      });
    });
  });

  given('[case3] no package.json staged', () => {
    when('[t0] the gate runs', () => {
      const result = useThen('it passes', async () =>
        runGateIn({ slug: 'check-yalc-none', packageJson: null, yalc: null }),
      );

      then('it exits 0 and says naught', () => {
        expect(result).toEqual({ status: 0, stdout: '', stderr: '' });
      });
    });
  });

  given('[case4] yalc installed, and its check finds references', () => {
    when('[t0] the gate runs', () => {
      const result = useThen('it halts', async () =>
        runGateIn({
          slug: 'check-yalc-check-found',
          packageJson: { name: 'sandpine-lessons' },
          yalc: { exit: 1, output: 'Yalc dependencies found: surf-forecast' },
        }),
      );

      then('it exits 2 and quotes what yalc said', () => {
        expect(result.status).toEqual(2);
        expect(result.stderr).toContain(
          '✋ ConstraintError: package.json has yalc references',
        );
        expect(result.stderr).toContain(
          '├─ yalc said: Yalc dependencies found: surf-forecast',
        );
      });

      then('the words a human reads are pinned', () => {
        expect(result.stderr).toMatchSnapshot();
      });
    });
  });

  given('[case5] yalc installed, and its check crashes', () => {
    when('[t0] the gate runs', () => {
      const result = useThen('it fails', async () =>
        runGateIn({
          slug: 'check-yalc-check-crash',
          packageJson: { name: 'sandpine-lessons' },
          yalc: { exit: 1, output: 'cannot read the wax log' },
        }),
      );

      then('it exits 1, a malfunction, never a constraint or a pass', () => {
        expect(result.status).toEqual(1);
        expect(result.stderr).toContain(
          '💥 MalfunctionError: yalc check failed, so yalc references cannot be ruled out',
        );
        expect(result.stderr).toContain('├─ output: cannot read the wax log');
      });

      then('the words a human reads are pinned', () => {
        expect(result.stderr).toMatchSnapshot();
      });
    });
  });

  given('[case6] yalc installed, and its check is clean', () => {
    when('[t0] the gate runs', () => {
      const result = useThen('it passes', async () =>
        runGateIn({
          slug: 'check-yalc-check-clean',
          packageJson: { name: 'sandpine-lessons' },
          yalc: { exit: 0, output: '' },
        }),
      );

      then('it exits 0 and says naught', () => {
        expect(result).toEqual({ status: 0, stdout: '', stderr: '' });
      });
    });
  });
});
