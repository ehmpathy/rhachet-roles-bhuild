import { execFileSync } from 'child_process';
import * as fs from 'fs';
import * as path from 'path';
import { genTempDir, given, then, useThen, when } from 'test-fns';

import { invokeSkillViaBash } from '../../../.test/utils/invokeSkillViaBash';

const SKILL = path.join(__dirname, 'decomposition.init.sh');

/**
 * .note = a full run calls init.behavior and the upgrade skill through rhachet, so this
 *         test covers the offline paths: the help, and the refusals that fire before any
 *         route is made. the full run is proven as a consumer runs it, in
 *         blackbox/role=decomposer/skill.decomposition.init.acceptance.test.ts
 */
describe('decomposition.init.sh', () => {
  given('[case1] the skill is asked for help', () => {
    when('[t0] --help runs', () => {
      const result = useThen('the skill runs', () =>
        invokeSkillViaBash({ skill: SKILL, args: ['--help'] }),
      );

      then('it exits 0, and names what, why, usage, and guarantee', () => {
        expect(result.exitCode).toEqual(0);
        for (const part of ['.what', '.why', 'usage:', 'guarantee:'])
          expect(result.stdout).toContain(part);
        expect(result.stdout).toMatchSnapshot();
      });
    });
  });

  given('[case2] no --via, or an unknown one', () => {
    when('[t0] it runs with no --via', () => {
      const result = useThen('the skill runs', () =>
        invokeSkillViaBash({
          skill: SKILL,
          args: ['--name', 'lesson-reminders'],
        }),
      );

      then('it refuses with exit 2, names both vias, and names the fix', () => {
        expect(result.exitCode).toEqual(2);
        expect(result.stderr).toContain('--via must be shepherd or marathon');
        expect(result.stderr).toContain('shepherd:');
        expect(result.stderr).toContain('marathon:');
        expect(result.stderr).toContain('└─ fix: ');
        expect(result.stderr).toMatchSnapshot();
      });
    });

    when('[t1] it runs with --via parade', () => {
      const result = useThen('the skill runs', () =>
        invokeSkillViaBash({
          skill: SKILL,
          args: ['--via', 'parade', '--name', 'lesson-reminders'],
        }),
      );

      then('it refuses with exit 2, and names the fix', () => {
        expect(result.exitCode).toEqual(2);
        expect(result.stderr).toContain("got 'parade'");
        expect(result.stderr).toContain('└─ fix: ');
        expect(result.stderr).toMatchSnapshot();
      });
    });
  });

  given('[case3] --via marathon, whose upgrade is not yet paved', () => {
    when('[t0] it runs', () => {
      const result = useThen('the skill runs', () =>
        invokeSkillViaBash({
          skill: SKILL,
          args: ['--via', 'marathon', '--name', 'lesson-reminders'],
        }),
      );

      then('it refuses with exit 2, and names the fix', () => {
        expect(result.exitCode).toEqual(2);
        expect(result.stderr).toContain('behavior.upgrade.for.marathon');
        expect(result.stderr).toContain('use --via shepherd');
        expect(result.stderr).toMatchSnapshot();
      });
    });
  });

  given('[case4] the alias, init.decomposition', () => {
    const ALIAS = path.join(__dirname, 'init.decomposition.sh');
    const CALLS = [
      { name: '--help', args: ['--help'] },
      { name: 'no --via', args: ['--name', 'lesson-reminders'] },
      {
        name: '--via marathon',
        args: ['--via', 'marathon', '--name', 'lesson-reminders'],
      },
    ];

    CALLS.forEach((call, i) =>
      when(`[t${i}] it runs with ${call.name}`, () => {
        const results = useThen('both names run', () => ({
          alias: invokeSkillViaBash({ skill: ALIAS, args: call.args }),
          main: invokeSkillViaBash({ skill: SKILL, args: call.args }),
        }));

        then('it answers exactly as decomposition.init does', () => {
          expect(results.alias).toEqual(results.main);
        });
      }),
    );
  });

  given('[case6] --size nano, which has no roadmap stone', () => {
    when('[t0] it runs with --via shepherd', () => {
      const result = useThen('the skill runs', () => {
        const dir = genTempDir({ slug: 'decomposition-nano', git: true });
        const run = invokeSkillViaBash({
          skill: SKILL,
          args: ['--via', 'shepherd', '--name', 'x', '--size', 'nano'],
          cwd: dir,
        });
        return { run, made: fs.existsSync(path.join(dir, '.behavior')) };
      });

      then('it refuses with exit 2 before any route is made', () => {
        expect(result.run.exitCode).toEqual(2);
        expect(result.run.stderr).toContain('--size nano has no roadmap stone');
        expect(result.run.stderr).toContain('└─ fix: ');
        expect(result.made).toEqual(false);
        expect(result.run.stderr).toMatchSnapshot();
      });
    });
  });

  given('[case7] a branch bound to a route of another name', () => {
    when('[t0] it runs with --name of a route that is not bound', () => {
      const result = useThen('the skill runs', () => {
        const dir = genTempDir({ slug: 'decomposition-bound', git: true });
        execFileSync('git', ['checkout', '-q', '-B', 'feat/board-rentals'], {
          cwd: dir,
        });
        const route = '.behavior/v2026_12_01.board-rentals/.route';
        fs.mkdirSync(path.join(dir, route), { recursive: true });
        fs.writeFileSync(
          path.join(dir, route, '.bind.feat.board-rentals.flag'),
          '',
        );
        return invokeSkillViaBash({
          skill: SKILL,
          args: ['--via', 'shepherd', '--name', 'lesson-reminders'],
          cwd: dir,
        });
      });

      then('it refuses with exit 2, and upgrades no other route', () => {
        expect(result.exitCode).toEqual(2);
        expect(result.stdout).toEqual('');
        expect(result.stderr).toContain(
          'is bound to v2026_12_01.board-rentals, not to a route named lesson-reminders',
        );
        expect(result.stderr).toContain('└─ fix: ');
        expect(result.stderr).toMatchSnapshot();
      });
    });
  });

  given('[case8] a repo that has not linked the role shepherd', () => {
    when('[t0] it runs with --via shepherd', () => {
      const result = useThen('the skill runs', () => {
        const dir = genTempDir({ slug: 'decomposition-unlinked', git: true });
        const run = invokeSkillViaBash({
          skill: SKILL,
          args: ['--via', 'shepherd', '--name', 'lesson-reminders'],
          cwd: dir,
        });
        return { run, made: fs.existsSync(path.join(dir, '.behavior')) };
      });

      then('it refuses with exit 2 before any route is made', () => {
        expect(result.run.exitCode).toEqual(2);
        expect(result.run.stderr).toContain('the shepherd role is not linked');
        expect(result.run.stderr).toContain('└─ fix: ');
        expect(result.made).toEqual(false);
        expect(result.run.stderr).toMatchSnapshot();
      });
    });
  });

  given('[case5] a --dir that does not exist', () => {
    when('[t0] it runs with --via shepherd', () => {
      const result = useThen('the skill runs', () =>
        invokeSkillViaBash({
          skill: SKILL,
          args: ['--via', 'shepherd', '--name', 'x', '--dir', 'absent'],
        }),
      );

      then('it refuses with exit 2, names the directory, and the fix', () => {
        expect(result.exitCode).toEqual(2);
        expect(result.stderr).toContain('--dir not found: absent');
        expect(result.stderr).toContain('└─ fix: ');
        expect(result.stderr).toMatchSnapshot();
      });
    });
  });
});
