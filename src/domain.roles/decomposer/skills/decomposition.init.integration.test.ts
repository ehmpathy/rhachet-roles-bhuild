import * as path from 'path';
import { given, then, useThen, when } from 'test-fns';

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
