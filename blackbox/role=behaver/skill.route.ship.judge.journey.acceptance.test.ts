import { execSync } from 'child_process';
import * as fs from 'fs';
import * as path from 'path';

import { given, then, useBeforeAll, when } from 'test-fns';

import {
  asStreamsOutput,
  genGuardedBehaviorScene,
  promiseAllReviewSelfs,
  type SkillCallResult,
  setRouteDriven,
  setStoneAs,
  setStonesDeleted,
} from './.test/skill.init.behavior.guards.journey';
import { genShipStandIns } from './.test/skill.route.ship.standins';

/**
 * .what = the four ship judges, live under the bhrain driver: each refuses, then passes
 * .why = a stubbed judge proves the guard names it; only a live one proves the verdict the
 *        driver reads. `gh` and the radio queue are stand-ins (genShipStandIns), so a temp repo
 *        with a local remote can walk every judge from refused to passed
 *
 * .note = 6.preship: flagged? · 7.3.release: pull-approved?, dispatched?, fellable?
 */

const setCommittedAndPushed = (input: { repoDir: string }): void => {
  execSync('git add -A && git commit -q --allow-empty -m "sample work"', {
    cwd: input.repoDir,
    stdio: 'pipe',
  });
  execSync('git push -q', { cwd: input.repoDir, stdio: 'pipe' });
};

const setYieldStaged = (input: {
  repoDir: string;
  behaviorDir: string;
  stone: string;
}): void => {
  const yieldPath = path.join(input.behaviorDir, `${input.stone}.yield.md`);
  fs.writeFileSync(yieldPath, `# ${input.stone}\n\ntest ${input.stone}.`);
  execSync(`git add -f "${yieldPath}"`, { cwd: input.repoDir, stdio: 'pipe' });
};

describe('skill.route.ship.judge.journey', () => {
  given('[case1] a route at its last three stones, with live ship judges', () => {
    const scene = useBeforeAll(async () => {
      const behavior = genGuardedBehaviorScene({
        prefix: 'journey-ship',
        size: 'medi',
        shipJudges: 'live',
      });
      execSync('git rm -r -q src && git commit -q -m "drop src"', {
        cwd: behavior.repoDir,
        stdio: 'pipe',
      });
      setStonesDeleted({
        ...behavior,
        stones: ['1.*', '2.*', '3.*', '4.*', '5.*'],
      });
      const standIns = genShipStandIns({ repoDir: behavior.repoDir });
      standIns.setRemote();
      const withStandIns = { ...behavior, standInDir: standIns.standInDir };

      // a one-way call no pull names yet, for flagged?
      const fulcrumDir = path.join(behavior.behaviorDir, '.fulcrums');
      fs.mkdirSync(fulcrumDir, { recursive: true });
      fs.writeFileSync(
        path.join(fulcrumDir, 'inventory.of=fulcrums.case=F001-sample-call.md'),
        [
          '---',
          'rework: dirty',
          'revoke: one-way',
          'confidence: 90%',
          'verdict: null',
          '---',
          '# a one-way sample call',
          '',
        ].join('\n'),
      );

      setRouteDriven(withStandIns);

      // [t1] 6.preship: flagged? refuses a pull that names no call, then passes one that does
      setYieldStaged({ ...behavior, stone: '6.preship' });
      setStoneAs({ ...withStandIns, stone: '6.preship', as: 'passed' });
      promiseAllReviewSelfs({ ...behavior, stone: '6.preship' });
      const preshipRefused = setStoneAs({
        ...withStandIns,
        stone: '6.preship',
        as: 'passed',
      });
      standIns.setPull({
        body: '## calls to check\n\n- [F001] one-way · a one-way sample call\n',
      });
      const preshipPassed = setStoneAs({
        ...withStandIns,
        stone: '6.preship',
        as: 'passed',
      });

      // [t2] 7.1.reflect has no ship judge: pass it through
      setYieldStaged({ ...behavior, stone: '7.1.reflect' });
      setStoneAs({ ...withStandIns, stone: '7.1.reflect', as: 'passed' });
      promiseAllReviewSelfs({ ...behavior, stone: '7.1.reflect' });
      const reflectPassed = setStoneAs({
        ...withStandIns,
        stone: '7.1.reflect',
        as: 'passed',
      });

      // [t3] 7.3.release: an unsent cascade, an unapproved pull, an uncommitted yield
      const cascadePath = path.join(
        behavior.behaviorDir,
        '.cascades',
        'CL001-sample.md',
      );
      fs.mkdirSync(path.dirname(cascadePath), { recursive: true });
      fs.writeFileSync(
        cascadePath,
        [
          '---',
          'from: self',
          'repo: sandpine/svc-lessons',
          'task: null',
          'hazardous: no',
          'pointless: no',
          'bothersome: no',
          '---',
          '# a reminder to send twice',
          '',
          'where · why not here · the shape of the repair',
          '',
        ].join('\n'),
      );
      setYieldStaged({ ...behavior, stone: '7.3.release' });
      setStoneAs({ ...withStandIns, stone: '7.3.release', as: 'passed' });
      promiseAllReviewSelfs({ ...behavior, stone: '7.3.release' });
      const passRelease = (): SkillCallResult =>
        setStoneAs({ ...withStandIns, stone: '7.3.release', as: 'passed' });

      const releaseRefusedUnapproved = passRelease();
      standIns.setReviews([
        { login: 'bert', verdict: 'APPROVED', association: 'MEMBER' },
      ]);
      const releaseRefusedUnsent = passRelease();
      fs.writeFileSync(
        cascadePath,
        fs
          .readFileSync(cascadePath, 'utf-8')
          .replace(
            'task: null',
            'task: dropped. the journey sends no task, so it drops this one',
          ),
      );
      const releaseRefusedUnpushed = passRelease();
      setCommittedAndPushed(behavior);
      const releasePassed = passRelease();

      return {
        ...behavior,
        preshipRefused,
        preshipPassed,
        reflectPassed,
        releaseRefusedUnapproved,
        releaseRefusedUnsent,
        releaseRefusedUnpushed,
        releasePassed,
      };
    });

    afterAll(() => scene.cleanup());

    when('[t1] 6.preship is passed', () => {
      then('flagged? refuses while the pull names no call, and names it', () => {
        expect(scene.preshipRefused.code).not.toEqual(0);
        const output = asStreamsOutput({ call: scene.preshipRefused });
        expect(output).toContain('F001');
      });

      then('flagged? passes once the pull names the call', () => {
        const output = asStreamsOutput({ call: scene.preshipPassed });
        expect(scene.preshipPassed.code).toEqual(0);
        expect(output).toContain('passage = allowed');
      });
    });

    when('[t2] 7.1.reflect is passed', () => {
      then('it passes, for it has no ship judge', () => {
        expect(scene.reflectPassed.code).toEqual(0);
      });
    });

    when('[t3] 7.3.release is passed', () => {
      then('pull-approved? refuses while no approval stands', () => {
        expect(scene.releaseRefusedUnapproved.code).not.toEqual(0);
        expect(
          asStreamsOutput({ call: scene.releaseRefusedUnapproved }),
        ).toContain('no approval that counts');
        expect(
          asStreamsOutput({ call: scene.releaseRefusedUnapproved }),
        ).toContain('ask for a review of the pull, then run this judge again');
      });

      then('dispatched? refuses a cascade that is not sent', () => {
        expect(scene.releaseRefusedUnsent.code).not.toEqual(0);
        expect(asStreamsOutput({ call: scene.releaseRefusedUnsent })).toContain(
          'CL001-sample',
        );
      });

      then('fellable? refuses a tree that is not committed and pushed', () => {
        expect(scene.releaseRefusedUnpushed.code).not.toEqual(0);
        expect(
          asStreamsOutput({ call: scene.releaseRefusedUnpushed }),
        ).toContain('uncommitted');
      });

      then('each judge passes once its fact is met, and the stone passes', () => {
        const output = asStreamsOutput({ call: scene.releasePassed });
        expect(scene.releasePassed.code).toEqual(0);
        expect(output).toContain('passage = allowed');
      });
    });
  });
});
