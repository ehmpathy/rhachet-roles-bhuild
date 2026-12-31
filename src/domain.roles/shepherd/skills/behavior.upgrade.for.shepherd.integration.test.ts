import * as fs from 'fs';
import * as path from 'path';
import { genTempDir, given, then, useBeforeAll, useThen, when } from 'test-fns';

import { invokeSkillViaBash } from '../../../.test/utils/invokeSkillViaBash';

const SKILL = path.join(__dirname, 'behavior.upgrade.for.shepherd.sh');
const ROUTE = '.behavior/v2026_12_01.feat-lesson-reminders';
const MARKER = '<!-- behavior.upgrade.for.shepherd -->';

/**
 * .note = the skill edits files of one route and runs no network call, so every case
 *         builds a real route in a temp repo and reads the files back
 */
describe('behavior.upgrade.for.shepherd.sh', () => {
  const genRoute = (input: {
    slug: string;
    stones: Record<string, string>;
  }) => {
    const dir = genTempDir({ slug: input.slug, git: true });
    fs.mkdirSync(path.join(dir, ROUTE), { recursive: true });
    for (const [name, text] of Object.entries(input.stones))
      fs.writeFileSync(path.join(dir, ROUTE, name), text);
    return dir;
  };
  const read = (dir: string, name: string) =>
    fs.readFileSync(path.join(dir, ROUTE, name), 'utf8');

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

  given('[case2] input the skill must refuse', () => {
    const scene = useBeforeAll(async () => ({
      noRoadmap: genRoute({
        slug: 'upgrade-shepherd-case2-none',
        stones: { '1.vision.stone': 'vision\n' },
      }),
      unbound: genTempDir({
        slug: 'upgrade-shepherd-case2-unbound',
        git: true,
      }),
    }));

    when('[t0] the route has no roadmap stone', () => {
      const result = useThen('the skill runs', () =>
        invokeSkillViaBash({
          skill: SKILL,
          args: ['--route', ROUTE],
          cwd: scene.noRoadmap,
        }),
      );

      then('it refuses with exit 2, and says why', () => {
        expect(result.exitCode).toEqual(2);
        expect(result.stderr).toContain('ConstraintError: no roadmap stone');
        expect(result.stderr).toContain('└─ fix: ');
      });
    });

    when('[t1] no route is named, and none is bound', () => {
      const result = useThen('the skill runs', () =>
        invokeSkillViaBash({ skill: SKILL, args: [], cwd: scene.unbound }),
      );

      then('it refuses with exit 2, and names the fix', () => {
        expect(result.exitCode).toEqual(2);
        expect(result.stderr).toContain('no route is bound');
        expect(result.stderr).toContain('--route <dir>');
      });
    });

    when('[t2] the mode is unknown', () => {
      const result = useThen('the skill runs', () =>
        invokeSkillViaBash({
          skill: SKILL,
          args: ['--mode', 'now'],
          cwd: scene.unbound,
        }),
      );

      then('it refuses with exit 2', () => {
        expect(result.exitCode).toEqual(2);
        expect(result.stderr).toContain('--mode must be plan or apply');
        expect(result.stderr).toContain('└─ fix: ');
      });
    });
  });

  given('[case3] a plain route, and a stone a prior version marked', () => {
    const scene = useBeforeAll(async () => ({
      dir: genRoute({
        slug: 'upgrade-shepherd-case3',
        stones: {
          '1.vision.stone': 'a vision for lesson reminders\n',
          '2.1.criteria.blackbox.stone': `criteria\n\n${MARKER}\n## shepherded\nold block\n`,
          '3.3.1.blueprint.product.stone': 'a blueprint\n',
          '4.1.roadmap.stone': 'a roadmap\n',
          '4.1.roadmap.guard':
            'brain: claude-sonnet-5-5[1m]\n\njudges:\n  - echo ok\n',
          '1.vision.guard': 'brain: claude-opus-5-9[1m]\n',
        },
      }),
    }));

    when('[t0] it runs in plan mode', () => {
      const result = useThen('the skill runs', () =>
        invokeSkillViaBash({
          skill: SKILL,
          args: ['--route', ROUTE],
          cwd: scene.dir,
        }),
      );

      then('it lists each change, and writes naught', () => {
        expect(result.exitCode).toEqual(0);
        expect(result.stdout).toContain('plan only');
        expect(result.stdout).toMatchSnapshot();
        expect(read(scene.dir, '1.vision.stone')).toEqual(
          'a vision for lesson reminders\n',
        );
      });
    });

    when('[t1] it runs in apply mode', () => {
      const result = useThen('the skill runs', () =>
        invokeSkillViaBash({
          skill: SKILL,
          args: ['--route', ROUTE, '--mode', 'apply'],
          cwd: scene.dir,
        }),
      );

      then('it exits 0', () => {
        expect(result.exitCode).toEqual(0);
        expect(result.stdout).toContain(
          'shepherded: this route sees the whole',
        );
      });

      then('the vision, blueprint, and roadmap each carry one block', () => {
        for (const name of [
          '1.vision.stone',
          '3.3.1.blueprint.product.stone',
          '4.1.roadmap.stone',
        ])
          expect(read(scene.dir, name).split(MARKER).length).toEqual(2);
        expect(read(scene.dir, '1.vision.stone')).toContain(
          'a vision for lesson reminders',
        );
      });

      then('the block a prior version left on another stone is gone', () => {
        expect(read(scene.dir, '2.1.criteria.blackbox.stone')).toEqual(
          'criteria\n',
        );
      });

      then(
        'the roadmap guard gains the approved? judge, and keeps its own',
        () => {
          const guard = read(scene.dir, '4.1.roadmap.guard');
          expect(guard).toContain('--mechanism approved?');
          expect(guard).toContain('echo ok');
        },
      );

      then('a guard on a smaller brain drives on opus', () => {
        const guard = read(scene.dir, '4.1.roadmap.guard');
        expect(guard).toMatch(/^brain: claude-opus-/m);
        expect(guard).not.toContain('sonnet');
      });

      then('a guard that drives on opus keeps the version it names', () => {
        expect(read(scene.dir, '1.vision.guard')).toEqual(
          'brain: claude-opus-5-9[1m]\n',
        );
      });
    });

    when('[t2] it runs again in apply mode', () => {
      const before = useThen('the files are read', () => ({
        vision: read(scene.dir, '1.vision.stone'),
        guard: read(scene.dir, '4.1.roadmap.guard'),
      }));
      const result = useThen('the skill runs', () =>
        invokeSkillViaBash({
          skill: SKILL,
          args: ['--route', ROUTE, '--mode', 'apply'],
          cwd: scene.dir,
        }),
      );

      then('it finds naught to do, and changes no file', () => {
        expect(result.exitCode).toEqual(0);
        expect(result.stdout).toContain('already shepherded');
        expect(read(scene.dir, '1.vision.stone')).toEqual(before.vision);
        expect(read(scene.dir, '4.1.roadmap.guard')).toEqual(before.guard);
      });
    });
  });

  given('[case4] a roadmap stone with no guard', () => {
    const scene = useBeforeAll(async () => ({
      dir: genRoute({
        slug: 'upgrade-shepherd-case4',
        stones: { '4.1.roadmap.stone': 'a roadmap\n' },
      }),
    }));

    when('[t0] it runs in apply mode', () => {
      const result = useThen('the skill runs', () =>
        invokeSkillViaBash({
          skill: SKILL,
          args: ['--route', ROUTE, '--mode', 'apply'],
          cwd: scene.dir,
        }),
      );

      then('it writes a guard with the approved? judge', () => {
        expect(result.exitCode).toEqual(0);
        expect(read(scene.dir, '4.1.roadmap.guard')).toContain(
          '--mechanism approved?',
        );
      });
    });
  });
});
