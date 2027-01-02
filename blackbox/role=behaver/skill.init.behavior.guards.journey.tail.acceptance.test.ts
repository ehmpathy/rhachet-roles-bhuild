import { execSync } from 'child_process';
import * as fs from 'fs';
import * as path from 'path';

import { given, then, useBeforeAll, when } from 'test-fns';

import {
  asStreamsOutput,
  genGuardedBehaviorScene,
  getStonesPassed,
  promiseAllReviewSelfs,
  runSkill,
  setRouteDriven,
  setStoneAs,
  setStonesDeleted,
} from './.test/skill.init.behavior.guards.journey';
import { asSnapshotStable } from './.test/skill.init.behavior.utils';

/**
 * .what = the end of the journey: 6.preship, 7.1.reflect, 7.3.release, then the route's end
 * .why = these are the last three stones of every route init writes (#590); this drives a route
 *        through them under the bhrain driver, so their order and their guards are proven live —
 *        not only by name order and template text
 *
 * .note = the self-review roster is stubbed to one slug per guard (genGuardedBehaviorScene), per
 *         rule.forbid.live-review-rosters-in-acceptance-journeys; `peer: []` stays verbatim,
 *         since it is the shape under test. each tail stone has a roster: 6.preship and
 *         7.3.release one (has-fresh-vision-and-pull), 7.1.reflect two
 * .note = each shipgate judge on 6.preship and 7.3.release is stubbed to pass (a temp repo has no
 *         pull, remote, or radio, so a live judge could only refuse); the guard line that names
 *         each judge is checked by templates.tail.integration.test.ts, each verdict by
 *         getShipVerdict.integration.test.ts
 * .note = the commit, push and release never run: a temp repo has no remote. the one
 *         `git commit` here is setup (the drop of `src/`). those acts are template text, held by
 *         templates.tail.integration.test.ts
 * .note = route.drive halts at each tail stone (the brain switch cannot land in a test session);
 *         the frontier is proven by its `stone =` and `brain =` rows, the snap stops at the
 *         halt header, and passage is driven by `route.stone.set` directly
 */

/**
 * .what = a drive's output, cut after its halt header
 * .why  = the drive's claim under test is the frontier: its stone and its brain. below the halt
 *         header sits the host's cause (a `clone whoami` probe that times out on one host fails
 *         at once on another), so the snap keeps the header, which closes the tree, and stops
 *         there; it reads the same on every host
 */
const HALT_ROW = '└─ ✋ halted, brain switch could not land';
const asDriveOutputThroughFrontier = (input: { output: string }): string => {
  const index = input.output.indexOf(HALT_ROW);
  if (index === -1) return input.output;
  return input.output.slice(0, index + HALT_ROW.length);
};

describe('skill.init.behavior.guards.journey.tail', () => {
  given('[case1] a heavy-guard behavior opened at its last three stones', () => {
    const scene = useBeforeAll(async () => {
      const behavior = genGuardedBehaviorScene({
        prefix: 'journey-tail',
        size: 'medi',
      });

      // drop the scene's src/: it exists for the execution guard, whose artifact glob
      // (`src/**/*`) would make route.stone.del retain 5.1 as a stone with work on record
      execSync('git rm -r -q src && git commit -q -m "drop src"', {
        cwd: behavior.repoDir,
        stdio: 'pipe',
      });

      // drop every stone before the tail, so the drive's frontier is 6.preship
      setStonesDeleted({
        ...behavior,
        stones: ['1.*', '2.*', '3.*', '4.*', '5.*'],
      });

      // [t0] enter the preship stone
      const preshipDrive = setRouteDriven(behavior);

      // [t1] preship: yield written, its one self-review asked, promised, passed
      setYieldStaged({ ...behavior, stone: '6.preship' });
      const preshipPassWithoutPromise = setStoneAs({
        ...behavior,
        stone: '6.preship',
        as: 'passed',
      });
      promiseAllReviewSelfs({ ...behavior, stone: '6.preship' });
      const preshipPass = setStoneAs({
        ...behavior,
        stone: '6.preship',
        as: 'passed',
      });

      // [t2] the drive moves on to the reflect stone
      const reflectDrive = setRouteDriven(behavior);

      // [t3] reflect: yield written, self-review asked, promised, passed
      setYieldStaged({ ...behavior, stone: '7.1.reflect' });
      const reflectPassWithoutPromise = setStoneAs({
        ...behavior,
        stone: '7.1.reflect',
        as: 'passed',
      });
      promiseAllReviewSelfs({ ...behavior, stone: '7.1.reflect' });
      const reflectPassAfterPromise = setStoneAs({
        ...behavior,
        stone: '7.1.reflect',
        as: 'passed',
      });

      // [t4] the drive moves on to the release stone
      const releaseDrive = setRouteDriven(behavior);

      // [t5] release: yield written, its one self-review asked, promised, passed
      setYieldStaged({ ...behavior, stone: '7.3.release' });
      const releasePassWithoutPromise = setStoneAs({
        ...behavior,
        stone: '7.3.release',
        as: 'passed',
      });
      promiseAllReviewSelfs({ ...behavior, stone: '7.3.release' });
      const releasePass = setStoneAs({
        ...behavior,
        stone: '7.3.release',
        as: 'passed',
      });

      // [t6] the drive past the last stone
      const finalDrive = setRouteDriven(behavior);

      return {
        ...behavior,
        preshipDrive,
        preshipPassWithoutPromise,
        preshipPass,
        reflectDrive,
        reflectPassWithoutPromise,
        reflectPassAfterPromise,
        releaseDrive,
        releasePassWithoutPromise,
        releasePass,
        finalDrive,
      };
    });

    afterAll(() => scene.cleanup());

    when('[t0] the driver enters 6.preship', () => {
      then('the frontier is 6.preship, on sonnet, the build brain', () => {
        const output = asStreamsOutput({ call: scene.preshipDrive });
        expect(
          asSnapshotStable(asDriveOutputThroughFrontier({ output })),
        ).toMatchSnapshot();
        expect(output).toContain('stone = 6.preship');
        expect(output).toContain('brain = claude-sonnet-5-5[1m]');
        expect(output).toContain('halted, brain switch could not land');
      });
    });

    when('[t1] preship is promised and passed', () => {
      then('[a] blocked before the fresh-vision promise', () => {
        expect(scene.preshipPassWithoutPromise.code).not.toEqual(0);
        const output = asStreamsOutput({
          call: scene.preshipPassWithoutPromise,
        });
        expect(asSnapshotStable(output)).toMatchSnapshot();
        expect(output).toContain('review.self required');
      });

      then('[b] allowed after the promise: no peer round, the stubbed ship judges pass', () => {
        expect(scene.preshipPass.code).toEqual(0);
        const output = asStreamsOutput({ call: scene.preshipPass });
        expect(asSnapshotStable(output)).toMatchSnapshot();
        expect(output).toContain('passage = allowed');
      });
    });

    when('[t2] the driver drives on to 7.1.reflect', () => {
      then('the frontier is 7.1.reflect, on opus, the design brain', () => {
        const output = asStreamsOutput({ call: scene.reflectDrive });
        expect(
          asSnapshotStable(asDriveOutputThroughFrontier({ output })),
        ).toMatchSnapshot();
        expect(output).toContain('stone = 7.1.reflect');
        expect(output).toContain('brain = claude-opus-5-5[1m]');
        expect(output).toContain('halted, brain switch could not land');
      });
    });

    when('[t3] reflect is promised and passed', () => {
      // the [a] / [b] marks sort the snaps in journey order, since jest writes snaps by name
      then('[a] blocked before the self-review promise', () => {
        expect(scene.reflectPassWithoutPromise.code).not.toEqual(0);
        const output = asStreamsOutput({
          call: scene.reflectPassWithoutPromise,
        });
        expect(asSnapshotStable(output)).toMatchSnapshot();
        expect(output).toContain('review.self required');
      });

      then('[b] allowed after the self-review promise', () => {
        expect(scene.reflectPassAfterPromise.code).toEqual(0);
        const output = asStreamsOutput({ call: scene.reflectPassAfterPromise });
        expect(asSnapshotStable(output)).toMatchSnapshot();
        expect(output).toContain('passage = allowed');
      });
    });

    when('[t4] the driver drives on to 7.3.release', () => {
      then('the frontier is 7.3.release, on sonnet, the build brain', () => {
        const output = asStreamsOutput({ call: scene.releaseDrive });
        expect(
          asSnapshotStable(asDriveOutputThroughFrontier({ output })),
        ).toMatchSnapshot();
        expect(output).toContain('stone = 7.3.release');
        expect(output).toContain('brain = claude-sonnet-5-5[1m]');
      });
    });

    when('[t5] release is promised and passed', () => {
      then('[a] blocked before the fresh-vision promise', () => {
        expect(scene.releasePassWithoutPromise.code).not.toEqual(0);
        const output = asStreamsOutput({
          call: scene.releasePassWithoutPromise,
        });
        expect(asSnapshotStable(output)).toMatchSnapshot();
        expect(output).toContain('review.self required');
      });

      then('[b] allowed after the promise: no peer round, the stubbed ship judges pass', () => {
        expect(scene.releasePass.code).toEqual(0);
        const output = asStreamsOutput({ call: scene.releasePass });
        expect(asSnapshotStable(output)).toMatchSnapshot();
        expect(output).toContain('passage = allowed');
      });

      then('the three stones hold a passage marker, in route order', () => {
        const passed = getStonesPassed(scene);
        const order = ['6.preship', '7.1.reflect', '7.3.release'].map((stone) =>
          passed.indexOf(stone),
        );
        expect(order.every((index) => index >= 0)).toEqual(true);
        expect([...order].sort((a, b) => a - b)).toEqual(order);
      });
    });

    when('[t6] the driver drives past the last stone', () => {
      then('the route is complete: no next stone', () => {
        const output = asStreamsOutput({ call: scene.finalDrive });
        expect(asSnapshotStable(output)).toMatchSnapshot();
        expect(output).toContain('route complete');
        expect(output).not.toContain('stone = 7.3.release');
      });
    });
  });

  // case=14 [t0]: a route finished before the tail existed, re-inited at its own --size, reopens
  // at 6.preship. the re-init is the only upgrade path to the tail (F26)
  given('[case2] a nano route finished before the tail, re-inited at its own size', () => {
    const scene = useBeforeAll(async () => {
      const behavior = genGuardedBehaviorScene({
        prefix: 'journey-reinit',
        size: 'nano',
      });

      // strip the tail, so the route is one init wrote before #590
      setStonesDeleted({ ...behavior, stones: ['6.*', '7.*'] });

      // finish the route: pass each of its three stones through its guard
      setStoneFinished({ ...behavior, stone: '1.vision', approve: true });
      setStoneFinished({
        ...behavior,
        stone: '5.1.execution.from_vision',
        approve: false,
      });
      setStoneFinished({
        ...behavior,
        stone: '5.3.verification',
        approve: false,
      });

      // [t0] the finished route, before the re-init: no next stone
      const driveBeforeReinit = setRouteDriven(behavior);

      // [t1] re-init at the route's own size: the tail returns
      const reinit = runSkill({
        repo: 'bhuild',
        skill: 'init.behavior',
        args: '--name full-journey --guard heavy --size nano',
        cwd: behavior.repoDir,
      });

      // [t2] the drive reopens at the tail
      const driveAfterReinit = setRouteDriven(behavior);

      return { ...behavior, driveBeforeReinit, reinit, driveAfterReinit };
    });

    afterAll(() => scene.cleanup());

    when('[t0] the finished route is driven before the re-init', () => {
      then('the route is complete: every stone passed, no tail', () => {
        const output = asStreamsOutput({ call: scene.driveBeforeReinit });
        expect(output).toContain('route complete');
        const passed = getStonesPassed(scene);
        expect(passed).toContain('1.vision');
        expect(passed).toContain('5.1.execution.from_vision');
        expect(passed).toContain('5.3.verification');
      });
    });

    when('[t1] the route is re-inited at its own size', () => {
      then('the re-init adds the six tail files, and no other stone', () => {
        expect(scene.reinit.code).toEqual(0);
        const output = asStreamsOutput({ call: scene.reinit });
        expect(output).toContain('+ 6.preship.stone');
        expect(output).toContain('+ 6.preship.guard');
        expect(output).toContain('+ 7.1.reflect.stone');
        expect(output).toContain('+ 7.1.reflect.guard');
        expect(output).toContain('+ 7.3.release.stone');
        expect(output).toContain('+ 7.3.release.guard');
        expect(output).not.toContain('+ 1.vision.stone');
        expect(output).not.toContain('+ 5.1.execution.from_vision.stone');
        expect(output).not.toContain('+ 5.3.verification.stone');
      });
    });

    when('[t2] the driver drives the re-inited route', () => {
      then('the frontier reopens at 6.preship, on sonnet', () => {
        const output = asStreamsOutput({ call: scene.driveAfterReinit });
        expect(
          asSnapshotStable(asDriveOutputThroughFrontier({ output })),
        ).toMatchSnapshot();
        expect(output).toContain('stone = 6.preship');
        expect(output).toContain('brain = claude-sonnet-5-5[1m]');
      });
    });
  });
});

/**
 * .what = writes one stone's yield and stages it, as a driver would before a pass
 * .why  = bhrain refuses a pass while no `$stone.yield*` exists; the route dir is ignored, so
 *         the yield is force-added, since bhrain artifact detection reads staged changes
 */
const setYieldStaged = (input: {
  repoDir: string;
  behaviorDir: string;
  stone: string;
}): void => {
  const yieldPath = path.join(input.behaviorDir, `${input.stone}.yield.md`);
  fs.writeFileSync(yieldPath, `# ${input.stone}\n\ntest ${input.stone}.`);
  execSync(`git add -f "${yieldPath}"`, { cwd: input.repoDir, stdio: 'pipe' });
};

/**
 * .what = passes one stone through its guard, as a driver would: yield, ask, promise each self
 *         review, a human approval where the guard judges it, then pass
 * .why  = [case2] needs a finished route, so each step fails loud here, never as a later frontier
 *         that reads wrong for a reason the scene hid
 */
const setStoneFinished = (input: {
  repoDir: string;
  behaviorDir: string;
  routeDir: string;
  routeRel: string;
  stone: string;
  approve: boolean;
}): void => {
  // write the yield and stage it
  setYieldStaged(input);

  // ask the first self review, then promise every one
  setStoneAs({ ...input, as: 'passed' });
  promiseAllReviewSelfs(input);

  // a guard that judges `approved?` needs a human approval before the pass
  if (input.approve) setStoneAs({ ...input, as: 'approved' });

  // pass: the stubbed peers run, then the judges
  const passed = setStoneAs({ ...input, as: 'passed' });
  if (passed.code !== 0)
    throw new Error(
      `${input.stone} did not pass: code=${passed.code}, stdout=${passed.stdout}, stderr=${passed.stderr}`,
    );
};
