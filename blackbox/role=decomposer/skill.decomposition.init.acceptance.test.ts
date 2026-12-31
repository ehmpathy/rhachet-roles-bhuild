import fs from 'fs';
import path from 'path';
import { given, then, useBeforeAll, useThen, when } from 'test-fns';

import {
  genConsumerRepo,
  runRhachetSkill,
  setShepherdLinked,
} from '../.test/infra';
import { asSnapshotStable } from '../role=behaver/.test/skill.init.behavior.utils';

const MARKER = '<!-- behavior.upgrade.for.shepherd -->';

/**
 * .what = the one route of a repo, and the stones it has
 * .why = a second run must add no stone, so both runs are read the same way
 */
const getRouteOfRepo = (input: { repoDir: string }) => {
  const dirBehavior = path.join(input.repoDir, '.behavior');
  const routes = fs
    .readdirSync(dirBehavior)
    .filter((name) => name.endsWith('.lesson-reminders'));
  expect(routes).toHaveLength(1);
  const dir = path.join(dirBehavior, routes[0]!);
  return {
    dir,
    stones: fs
      .readdirSync(dir)
      .filter((name) => name.endsWith('.stone'))
      .sort(),
  };
};

/**
 * .why = the skill composes two others through rhachet: init.behavior (role behaver) and
 *        behavior.upgrade.for.shepherd (role shepherd). only a consumer with all three roles
 *        linked proves the whole; the refusals are proven beside the skill
 * .note = [t0] is the clamp on the args the skill proxies: rhachet hands each skill its own
 *         --repo, --role, and --skill, and to pass them on would make the run call itself
 */
describe('decomposition.init acceptance (as consumer)', () => {
  given('[case1] a branch with no route', () => {
    const scene = useBeforeAll(async () => {
      const consumer = genConsumerRepo({
        prefix: 'decomposition-init',
        branchName: 'feat/lesson-reminders',
      });
      setShepherdLinked({ repoDir: consumer.repoDir });
      return consumer;
    });

    const runInit = () =>
      runRhachetSkill({
        repo: 'bhuild',
        role: 'decomposer',
        skill: 'decomposition.init',
        args: '--via shepherd --name lesson-reminders',
        repoDir: scene.repoDir,
      });

    when('[t0] it runs with --via shepherd', () => {
      const result = useThen('the skill runs', () => runInit());

      then('it makes the route, then upgrades it for the shepherd', () => {
        // stderr sits in the comparison, so a refusal shows its own words
        expect(result).toMatchObject({ exitCode: 0, stderr: '' });
        expect(result.stdout).toContain(
          'shepherded: this route sees the whole',
        );
        expect(asSnapshotStable(result.stdout)).toMatchSnapshot();
      });

      then('the vision, blueprint, and roadmap each carry one block', () => {
        const route = getRouteOfRepo({ repoDir: scene.repoDir });
        for (const name of [
          '1.vision.stone',
          '3.3.1.blueprint.product.stone',
          '4.1.roadmap.stone',
        ]) {
          const text = fs.readFileSync(path.join(route.dir, name), 'utf8');
          expect(text.split(MARKER)).toHaveLength(2);
        }
      });
    });

    when('[t1] it runs again on the same branch', () => {
      const before = useThen('the stones are read', () =>
        getRouteOfRepo({ repoDir: scene.repoDir }),
      );
      const result = useThen('the skill runs', () => runInit());

      then('it finds the prior route, and leaves it as it was', () => {
        // stderr sits in the comparison, so a refusal shows its own words
        expect(result).toMatchObject({ exitCode: 0, stderr: '' });
        expect(result.stdout).toContain('init.behavior skipped');
        expect(result.stdout).toContain('already shepherded');
        expect(asSnapshotStable(result.stdout)).toMatchSnapshot();
      });

      then('no stone is added', () => {
        const after = getRouteOfRepo({ repoDir: scene.repoDir });
        expect(after.stones).toEqual(before.stones);
      });
    });
  });

  given('[case3] the args it proxies to init.behavior', () => {
    const scene = useBeforeAll(async () => {
      const consumer = genConsumerRepo({
        prefix: 'decomposition-init-proxied',
        branchName: 'lesson-reminders',
      });
      setShepherdLinked({ repoDir: consumer.repoDir });
      return consumer;
    });

    const runInit = (wish: string) =>
      runRhachetSkill({
        repo: 'bhuild',
        role: 'decomposer',
        skill: 'decomposition.init',
        args: '--via shepherd --name @branch --size mini --wish @stdin',
        repoDir: scene.repoDir,
        stdin: wish,
      });

    when('[t0] it names the branch, a smaller size, and a piped wish', () => {
      const result = useThen('the skill runs', () =>
        runInit('a surfer is reminded of a lesson'),
      );

      then('the route takes each, and is upgraded', () => {
        expect(result).toMatchObject({ exitCode: 0, stderr: '' });
        const route = getRouteOfRepo({ repoDir: scene.repoDir });
        expect(route.stones).toContain('4.1.roadmap.stone');
        // the default size, medi, adds this stone; mini does not
        expect(route.stones).not.toContain('2.3.criteria.blueprint.stone');
        expect(
          fs.readFileSync(path.join(route.dir, '0.wish.md'), 'utf8'),
        ).toContain('a surfer is reminded of a lesson');
        expect(result.stdout).toContain(
          'shepherded: this route sees the whole',
        );
        expect(asSnapshotStable(result.stdout)).toMatchSnapshot();
      });
    });

    when('[t1] it runs again, with another wish', () => {
      const result = useThen('the skill runs', () =>
        runInit('a surfer picks a board'),
      );

      then('the route keeps its wish, and each unused flag is named', () => {
        expect(result).toMatchObject({ exitCode: 0, stderr: '' });
        expect(result.stdout).toContain('--size, --wish went unused');
        const route = getRouteOfRepo({ repoDir: scene.repoDir });
        const wish = fs.readFileSync(path.join(route.dir, '0.wish.md'), 'utf8');
        expect(wish).toContain('a surfer is reminded of a lesson');
        expect(wish).not.toContain('a surfer picks a board');
        expect(asSnapshotStable(result.stdout)).toMatchSnapshot();
      });
    });
  });

  given('[case2] a consumer that has not linked the shepherd role', () => {
    const scene = useBeforeAll(async () =>
      genConsumerRepo({
        prefix: 'decomposition-init-unlinked',
        branchName: 'feat/lesson-reminders',
      }),
    );

    const runInit = () =>
      runRhachetSkill({
        repo: 'bhuild',
        role: 'decomposer',
        skill: 'decomposition.init',
        args: '--via shepherd --name lesson-reminders',
        repoDir: scene.repoDir,
      });

    when('[t0] it runs before the role is linked', () => {
      const result = useThen('the skill runs', () => runInit());

      then('it is refused with the link in view, and no route is made', () => {
        expect(result.exitCode).toEqual(2);
        expect(result.output).toContain('the shepherd role is not linked');
        expect(result.output).toContain('roles link');
        expect(asSnapshotStable(result.output)).toMatchSnapshot();
        const dirBehavior = path.join(scene.repoDir, '.behavior');
        const routes = fs.existsSync(dirBehavior)
          ? fs.readdirSync(dirBehavior)
          : [];
        expect(routes).toEqual([]);
      });
    });

    when('[t1] the role is linked, and it runs again', () => {
      const result = useThen('the skill runs', () => {
        setShepherdLinked({ repoDir: scene.repoDir });
        return runInit();
      });

      then('it makes the route, and upgrades it', () => {
        expect(result).toMatchObject({ exitCode: 0, stderr: '' });
        expect(result.stdout).not.toContain('found prior route');
        expect(result.stdout).toContain(
          'shepherded: this route sees the whole',
        );
        expect(
          getRouteOfRepo({ repoDir: scene.repoDir }).stones,
        ).toContain('4.1.roadmap.stone');
        expect(asSnapshotStable(result.stdout)).toMatchSnapshot();
      });
    });
  });
});
