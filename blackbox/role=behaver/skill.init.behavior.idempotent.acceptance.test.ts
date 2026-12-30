import fs from 'fs';
import path from 'path';
import { given, then, useBeforeAll, when } from 'test-fns';

import { genConsumerRepo } from '../.test/infra';

import {
  asSnapshotStable,
  runInitBehaviorSkillDirect,
} from './.test/skill.init.behavior.utils';

describe('init.behavior.idempotent', () => {
  given('[case5] direct: idempotent rerun on same behavior', () => {
    when('[t0] init.behavior executed twice with same name', () => {
      const scene = useBeforeAll(async () =>
        genConsumerRepo({ branchName: 'feature/idempotent-init-test' }),
      );

      then('second run succeeds (idempotent)', () => {
        const firstResult = runInitBehaviorSkillDirect({
          args: '--name same-behavior',
          repoDir: scene.repoDir,
        });
        expect(firstResult.exitCode).toBe(0);
        expect(firstResult.stdout).toContain('+ 0.wish.md');

        // snapshot first run for vibe-check
        expect(asSnapshotStable(firstResult.stdout)).toMatchSnapshot(
          'first run output',
        );

        const secondResult = runInitBehaviorSkillDirect({
          args: '--name same-behavior',
          repoDir: scene.repoDir,
        });
        expect(secondResult.exitCode).toBe(0);
        expect(secondResult.stdout).toContain('✓ 0.wish.md');

        // snapshot second run for vibe-check (idempotent markers)
        expect(asSnapshotStable(secondResult.stdout)).toMatchSnapshot(
          'second run output (idempotent)',
        );
      });
    });
  });

  given('[case6] direct: reuses extant behavior with different date prefix', () => {
    when('[t0] behavior exists with earlier date, init called with same name', () => {
      const scene = useBeforeAll(async () => {
        const consumer = genConsumerRepo({
          branchName: 'feature/reuse-date-test',
        });

        // create a behavior directory with an earlier date manually
        const earlierDateBehaviorName = 'v2025_01_01.reuse-date-feature';
        const behaviorDir = path.join(
          consumer.repoDir,
          '.behavior',
          earlierDateBehaviorName,
        );
        fs.mkdirSync(behaviorDir, { recursive: true });
        fs.writeFileSync(
          path.join(behaviorDir, '0.wish.md'),
          '# wish\n\noriginal wish from earlier date',
        );

        return { ...consumer, earlierDateBehaviorName, behaviorDir };
      });

      then('reuses the extant behavior directory', () => {
        // run init.behavior with the same name (but current date would be different)
        const result = runInitBehaviorSkillDirect({
          args: '--name reuse-date-feature',
          repoDir: scene.repoDir,
        });

        expect(result.exitCode).toBe(0);

        // should show the earlier date behavior, not create a new one
        expect(result.stdout).toContain('v2025_01_01.reuse-date-feature');

        // should show files as already present (kept), not created
        expect(result.stdout).toContain('✓ 0.wish.md');
      });

      then('does not create a new behavior directory with today date', () => {
        const behaviorRoot = path.join(scene.repoDir, '.behavior');
        const behaviorDirs = fs.readdirSync(behaviorRoot);

        // only the original behavior directory should exist
        expect(behaviorDirs.length).toBe(1);
        expect(behaviorDirs[0]).toBe(scene.earlierDateBehaviorName);
      });

      then('preserves original wish content', () => {
        const wishContent = fs.readFileSync(
          path.join(scene.behaviorDir, '0.wish.md'),
          'utf-8',
        );
        expect(wishContent).toContain('original wish from earlier date');
      });
    });
  });

  given('[case9] direct: idempotent reruns preserve both binds', () => {
    when('[t0] init.behavior executed three times on same behavior', () => {
      const scene = useBeforeAll(async () => {
        const consumer = genConsumerRepo({
          branchName: 'feature/idempotent-binds-test',
        });

        // first run creates files and binds
        const first = runInitBehaviorSkillDirect({
          args: '--name idem-test',
          repoDir: consumer.repoDir,
        });

        // find the behavior dir
        const behaviorRoot = path.join(consumer.repoDir, '.behavior');
        const behaviorDirs = fs.readdirSync(behaviorRoot);
        const behaviorDir = path.join(behaviorRoot, behaviorDirs[0]!);

        return { ...consumer, first, behaviorDir };
      });

      then('first run creates files and both binds succeed', () => {
        expect(scene.first.exitCode).toBe(0);
        expect(scene.first.stdout).toContain('+ 0.wish.md');

        // behavior bind succeeded
        expect(scene.first.stdout).toContain('branch bound to behavior');
        const behaviorBindDir = path.join(scene.behaviorDir, '.bind');
        expect(fs.existsSync(behaviorBindDir)).toBe(true);
        const behaviorBindFlags = fs.readdirSync(behaviorBindDir);
        expect(behaviorBindFlags.length).toBe(1);

        // route bind succeeded
        expect(scene.first.stdout).toContain('branch bound to route');
        const routeBindDir = path.join(scene.behaviorDir, '.route');
        expect(fs.existsSync(routeBindDir)).toBe(true);
        const routeBindFlags = fs
          .readdirSync(routeBindDir)
          .filter((f) => f.startsWith('.bind.'));
        expect(routeBindFlags.length).toBe(1);

        // snapshot for vibe-check
        expect(asSnapshotStable(scene.first.stdout)).toMatchSnapshot();
      });

      then('second and third runs are idempotent', () => {
        const second = runInitBehaviorSkillDirect({
          args: '--name idem-test',
          repoDir: scene.repoDir,
        });
        expect(second.exitCode).toBe(0);
        expect(second.stdout).toContain('✓ 0.wish.md');

        const third = runInitBehaviorSkillDirect({
          args: '--name idem-test',
          repoDir: scene.repoDir,
        });
        expect(third.exitCode).toBe(0);
        expect(third.stdout).toContain('✓ 0.wish.md');
      });

      then('bind files remain consistent after reruns', () => {
        // verify behavior bind unchanged
        const behaviorBindDir = path.join(scene.behaviorDir, '.bind');
        const behaviorBindFlags = fs.readdirSync(behaviorBindDir);
        expect(behaviorBindFlags.length).toBe(1);

        // verify route bind unchanged
        const routeBindDir = path.join(scene.behaviorDir, '.route');
        const routeBindFlags = fs
          .readdirSync(routeBindDir)
          .filter((f) => f.startsWith('.bind.'));
        expect(routeBindFlags.length).toBe(1);
      });
    });
  });

  given('[case10] direct: a route inited before the tail, re-inited at its own size', () => {
    when('[t0] init.behavior --size nano runs on a nano route that lacks the tail', () => {
      const TAIL_FILES = [
        '6.preship.stone',
        '6.preship.guard',
        '7.1.reflect.stone',
        '7.1.reflect.guard',
        '7.3.release.stone',
        '7.3.release.guard',
      ];

      const scene = useBeforeAll(async () => {
        const consumer = genConsumerRepo({
          branchName: 'feature/pre-tail-reinit-test',
        });

        // init a nano route, then remove its tail, so it reads as one inited before the tail
        const first = runInitBehaviorSkillDirect({
          args: '--name pre-tail --size nano',
          repoDir: consumer.repoDir,
        });
        if (first.exitCode !== 0)
          throw new Error(
            `the first init failed: exit=${first.exitCode}, stdout=${first.stdout}`,
          );
        const behaviorRoot = path.join(consumer.repoDir, '.behavior');
        const behaviorDirNames = fs.readdirSync(behaviorRoot);
        if (behaviorDirNames.length !== 1)
          throw new Error(
            `expected one behavior dir, found: ${behaviorDirNames.join(', ')}`,
          );
        const behaviorDir = path.join(behaviorRoot, behaviorDirNames[0]!);
        TAIL_FILES.forEach((name) => fs.rmSync(path.join(behaviorDir, name)));

        // re-init at the route's own size
        const reinit = runInitBehaviorSkillDirect({
          args: '--name pre-tail --size nano',
          repoDir: consumer.repoDir,
        });

        return { ...consumer, behaviorDir, reinit };
      });

      then('the stdout shows the tail created and the rest kept', () => {
        expect(scene.reinit.exitCode).toBe(0);
        TAIL_FILES.forEach((name) =>
          expect(scene.reinit.stdout).toContain(`+ ${name}`),
        );
        expect(scene.reinit.stdout).toContain('✓ 0.wish.md');
        expect(scene.reinit.stdout).toContain('✓ 1.vision.stone');
        expect(asSnapshotStable(scene.reinit.stdout)).toMatchSnapshot();
      });

      then('the six tail files are on disk again', () => {
        TAIL_FILES.forEach((name) =>
          expect(fs.existsSync(path.join(scene.behaviorDir, name))).toBe(true),
        );
      });
    });
  });

  // F23: a bare re-init takes the default size (medi), so a nano route gains every stone medi adds.
  // this pins that behavior as it ships; a council rule on F23 shows here as a snap diff.
  // the silent size change is a known surprise: no warn, and the tip still names 0.wish.md. its
  // cure is tracked in .dream/2026_10_24.init-behavior-warn-on-bare-reinit-of-extant-route.dream.md
  given('[case11] direct: a nano route, re-inited with no --size', () => {
    when('[t0] init.behavior runs bare on an extant nano route', () => {
      const scene = useBeforeAll(async () => {
        const consumer = genConsumerRepo({
          branchName: 'feature/bare-reinit-test',
        });

        // init a nano route
        const first = runInitBehaviorSkillDirect({
          args: '--name bare-reinit --size nano',
          repoDir: consumer.repoDir,
        });
        if (first.exitCode !== 0)
          throw new Error(
            `the first init failed: exit=${first.exitCode}, stdout=${first.stdout}`,
          );

        // re-init with no --size
        const reinit = runInitBehaviorSkillDirect({
          args: '--name bare-reinit',
          repoDir: consumer.repoDir,
        });

        return { ...consumer, reinit };
      });

      then('the nano files are kept and the medi stones are added', () => {
        expect(scene.reinit.exitCode).toBe(0);
        expect(scene.reinit.stdout).toContain('✓ 0.wish.md');
        expect(scene.reinit.stdout).toContain('✓ 6.preship.stone');
        expect(scene.reinit.stdout).toContain('✓ 7.1.reflect.stone');
        expect(scene.reinit.stdout).toContain('✓ 7.3.release.stone');
        expect(scene.reinit.stdout).toMatch(/\+ \S+\.stone/);
        expect(asSnapshotStable(scene.reinit.stdout)).toMatchSnapshot();
      });
    });
  });
});
