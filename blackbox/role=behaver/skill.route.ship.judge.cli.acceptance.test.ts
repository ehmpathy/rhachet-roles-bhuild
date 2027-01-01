import * as fs from 'fs';
import * as path from 'path';

import { given, then, useBeforeAll, when } from 'test-fns';

import {
  genConsumerRepo,
  runRhachetSkill,
  sanitizeOutput,
} from '../.test/infra';
import { genShipStandIns } from './.test/skill.route.ship.standins';

/**
 * .what = the route.ship.judge cli, as a peer reads it: help, each refusal, each pass, each argument error
 * .why = the journey asserts fragments of a judge through the driver; this snaps what the judge
 *        prints itself, so a reworded refusal or a glyph slip shows as a diff a reviewer reads
 *
 * .note = `gh` is a stand-in (genShipStandIns); the radio queue is real and empty
 * .mock = gh
 * .why = a real pull needs a github token, which the test keyrack lacks, and the answers must be
 *        fixed to make each refusal repeatable
 * .real = getShipVerdict.github.integration.test.ts reads the real github for each of
 *         dispatched?, pull-approved?, and flagged?; cicd runs it, since it has the token
 */

const ROUTE = '.behavior/v2026_01_01.sample';

const asCascadeFile = (input: { repo: string; task: string }): string =>
  [
    '---',
    'from: self',
    `repo: ${input.repo}`,
    `task: ${input.task}`,
    '---',
    '# a reminder to send twice',
    '',
    'where · why not here · the shape of the repair',
    '',
  ].join('\n');

/** masks the temp repo, whose path carries the run's own clock */
const asMasked = (text: string): string =>
  text.replace(/\/tmp\/\S*ship-judge-cli-\.\w+/g, '<repo>');

/** each stream apart: rhachet frames each with its own banner */
const asSnappable = (input: {
  stdout: string;
  stderr: string;
}): { stdout: string; stderr: string } => ({
  stdout: asMasked(sanitizeOutput(input.stdout).trim()),
  stderr: asMasked(sanitizeOutput(input.stderr).trim()),
});

describe('skill.route.ship.judge cli', () => {
  given('[case1] a consumer repo with a route and stand-ins for gh', () => {
    const scene = useBeforeAll(async () => {
      const consumer = await genConsumerRepo({ prefix: 'ship-judge-cli-' });
      const standIns = genShipStandIns({ repoDir: consumer.repoDir });
      const routeDir = path.join(consumer.repoDir, ROUTE);
      fs.mkdirSync(path.join(routeDir, '.cascades'), { recursive: true });
      const runJudge = (args: string) =>
        runRhachetSkill({
          repo: 'bhuild',
          role: 'behaver',
          skill: 'route.ship.judge',
          args,
          repoDir: consumer.repoDir,
          env: { PATH: `${standIns.standInDir}:${process.env.PATH}` },
          timeout: 60000,
        });
      return { consumer, standIns, routeDir, runJudge };
    });

    when('[t0] --help is asked', () => {
      const result = useBeforeAll(async () => scene.runJudge('--help'));

      then('it exits 0 and names each mechanism', () => {
        expect(result.exitCode).toEqual(0);
        expect(result.stdout).toContain(
          'flagged? | pull-approved? | dispatched? | fellable?',
        );
        expect(asSnappable(result)).toMatchSnapshot();
      });
    });

    when('[t1] the mechanism is not one of the four', () => {
      const result = useBeforeAll(async () =>
        scene.runJudge(`--mechanism nonesuch --stone 7.3.release --route ${ROUTE}`),
      );

      then('it refuses with a constraint that lists the four', () => {
        expect(result.exitCode).toEqual(2);
        expect(result.stderr).toContain('ConstraintError');
        expect(result.stderr).toContain(
          '--mechanism must be one of: flagged?, pull-approved?, dispatched?, fellable?',
        );
        expect(asSnappable(result)).toMatchSnapshot();
      });
    });

    when('[t2] no route is named', () => {
      const result = useBeforeAll(async () =>
        scene.runJudge(`--mechanism 'dispatched?' --stone 7.3.release`),
      );

      then('it refuses with a constraint that names the flag', () => {
        expect(result.exitCode).toEqual(2);
        expect(result.stderr).toContain('ConstraintError');
        expect(result.stderr).toContain('--route');
        expect(asSnappable(result)).toMatchSnapshot();
      });
    });

    when('[t3] a cascade from a dispute and one from a deferral are unsent', () => {
      const result = useBeforeAll(async () => {
        fs.writeFileSync(
          path.join(scene.routeDir, '.cascades', 'CL001-reminder-twice.md'),
          asCascadeFile({ repo: 'sandpine/svc-lessons', task: 'null' }),
        );
        fs.writeFileSync(
          path.join(scene.routeDir, '.cascades', 'CR002-board-count.md'),
          asCascadeFile({ repo: 'sandpine/svc-lessons', task: 'null' }),
        );
        return scene.runJudge(
          `--mechanism 'dispatched?' --stone 7.3.release --route ${ROUTE}`,
        );
      });

      then('dispatched? refuses, names both, and names the send line', () => {
        expect(result.exitCode).toEqual(2);
        const output = result.output;
        expect(output).toContain('CL001-reminder-twice');
        expect(output).toContain('CR002-board-count');
        expect(output).toContain('rhx radio.task.push --from');
        expect(asSnappable(result)).toMatchSnapshot();
      });
    });

    when('[t4] each cascade is dropped with a reason', () => {
      const result = useBeforeAll(async () => {
        ['CL001-reminder-twice.md', 'CR002-board-count.md'].forEach((name) =>
          fs.writeFileSync(
            path.join(scene.routeDir, '.cascades', name),
            asCascadeFile({
              repo: 'sandpine/svc-lessons',
              task: 'dropped. the repair landed in this pull',
            }),
          ),
        );
        return scene.runJudge(
          `--mechanism 'dispatched?' --stone 7.3.release --route ${ROUTE}`,
        );
      });

      then('dispatched? passes and lists the drops', () => {
        expect(result.exitCode).toEqual(0);
        expect(result.stdout).toContain('passed: true');
        expect(result.stdout).toContain('CL001-reminder-twice');
        expect(asSnappable(result)).toMatchSnapshot();
      });
    });

    when('[t5] no review stands on the pull', () => {
      const result = useBeforeAll(async () =>
        scene.runJudge(
          `--mechanism 'pull-approved?' --stone 7.3.release --route ${ROUTE}`,
        ),
      );

      then('pull-approved? refuses and names the fix', () => {
        expect(result.exitCode).toEqual(2);
        expect(result.output).toContain('no approval that counts');
        expect(result.output).toContain(
          'ask for a review of the pull, then run this judge again',
        );
        expect(asSnappable(result)).toMatchSnapshot();
      });
    });

    when('[t6] a member approves the pull', () => {
      const result = useBeforeAll(async () => {
        scene.standIns.setReviews([
          { login: 'bert', verdict: 'APPROVED', association: 'MEMBER' },
        ]);
        return scene.runJudge(
          `--mechanism 'pull-approved?' --stone 7.3.release --route ${ROUTE}`,
        );
      });

      then('pull-approved? passes', () => {
        expect(result.exitCode).toEqual(0);
        expect(result.stdout).toContain('passed: true');
        expect(asSnappable(result)).toMatchSnapshot();
      });
    });

    when('[t7] a one-way call is unruled, and the pull does not name it', () => {
      const result = useBeforeAll(async () => {
        const dir = path.join(scene.routeDir, '.fulcrums');
        fs.mkdirSync(dir, { recursive: true });
        fs.writeFileSync(
          path.join(dir, 'inventory.of=fulcrums.case=F012-reminder.md'),
          '---\nrework: clean\nrevoke: one-way\nconfidence: 95%\nverdict: null\n---\n# send the reminder twice\n',
        );
        return scene.runJudge(
          `--mechanism 'flagged?' --stone 6.preship --route ${ROUTE}`,
        );
      });

      then('flagged? refuses, names the call, and prints the set command', () => {
        expect(result.exitCode).toEqual(2);
        expect(result.output).toContain('the pull does not name: F012');
        expect(result.output).toContain(
          'rhx git.pull.description.set --which 891 --mode apply --from',
        );
        expect(asSnappable(result)).toMatchSnapshot();
      });
    });

    when('[t8] the pull names the call under calls to check', () => {
      const result = useBeforeAll(async () => {
        scene.standIns.setPull({
          body: '## calls to check\n\n- [F012] send the reminder twice\n',
        });
        return scene.runJudge(
          `--mechanism 'flagged?' --stone 6.preship --route ${ROUTE}`,
        );
      });

      then('flagged? passes', () => {
        expect(result.exitCode).toEqual(0);
        expect(result.stdout).toContain('passed: true');
        expect(asSnappable(result)).toMatchSnapshot();
      });
    });

    when('[t9] the tree of the consumer has paths not committed', () => {
      const result = useBeforeAll(async () =>
        scene.runJudge(
          `--mechanism 'fellable?' --stone 7.3.release --route ${ROUTE}`,
        ),
      );

      then('fellable? refuses and names the fix', () => {
        expect(result.exitCode).toEqual(2);
        expect(result.output).toContain('uncommitted');
        expect(result.output).toContain(
          'commit what is owed and push the branch, then run this judge again',
        );
        expect(result.stdout).toContain('passed: false');
        expect(result.stdout).toContain('      └─ commit what is owed and push the branch');
        expect(asSnappable(result)).toMatchSnapshot();
      });
    });

    when('[t10] the route names a dir that is absent', () => {
      const result = useBeforeAll(async () =>
        scene.runJudge(
          `--mechanism 'dispatched?' --stone 7.3.release --route .behavior/v2026_01_01.typo`,
        ),
      );

      then('it refuses, and names the route, rather than pass on no cascades', () => {
        expect(result.exitCode).toEqual(2);
        expect(result.stderr).toContain(
          '--route names a dir that is absent: .behavior/v2026_01_01.typo',
        );
        expect(asSnappable(result)).toMatchSnapshot();
      });
    });

    when('[t11] the route names a dir outside the repo', () => {
      const result = useBeforeAll(async () =>
        scene.runJudge(
          `--mechanism 'dispatched?' --stone 7.3.release --route ../elsewhere`,
        ),
      );

      then('it refuses, and says the route must sit inside the repo', () => {
        expect(result.exitCode).toEqual(2);
        expect(result.stderr).toContain('--route must name a dir inside');
        expect(asSnappable(result)).toMatchSnapshot();
      });
    });

    when('[t12] the branch has no pull', () => {
      const result = useBeforeAll(async () => {
        scene.standIns.setPullAbsent();
        return scene.runJudge(
          `--mechanism 'pull-approved?' --stone 7.3.release --route ${ROUTE}`,
        );
      });

      then('pull-approved? refuses with a constraint that says so', () => {
        expect(result.exitCode).toEqual(2);
        expect(result.output).toContain('no pull found for this branch');
        expect(asSnappable(result)).toMatchSnapshot();
      });
    });

    when('[t13] a member asks for changes on the pull', () => {
      const result = useBeforeAll(async () => {
        scene.standIns.setPull({ body: 'a pull of the sample route' });
        scene.standIns.setReviews([
          { login: 'bert', verdict: 'CHANGES_REQUESTED', association: 'MEMBER' },
        ]);
        return scene.runJudge(
          `--mechanism 'pull-approved?' --stone 7.3.release --route ${ROUTE}`,
        );
      });

      then('pull-approved? refuses, and names who asked for changes', () => {
        expect(result.exitCode).toEqual(2);
        expect(result.output).toContain('changes are requested by bert');
        expect(asSnappable(result)).toMatchSnapshot();
      });
    });

    when('[t14] gh faults on the read of the pull, with a stale login', () => {
      const result = useBeforeAll(async () => {
        scene.standIns.setPullFault();
        return scene.runJudge(
          `--mechanism 'flagged?' --stone 6.preship --route ${ROUTE}`,
        );
      });

      then('flagged? refuses, names the fault, and sends no one to open a pull', () => {
        expect(result.exitCode).toEqual(2);
        expect(result.output).toContain('the pull of this branch could not be read');
        expect(result.output).not.toContain('open its pull');
        expect(asSnappable(result)).toMatchSnapshot();
      });
    });
  });

  given('[case2] a consumer dir that is no git worktree', () => {
    const scene = useBeforeAll(async () => {
      const consumer = await genConsumerRepo({ prefix: 'ship-judge-nogit-' });
      fs.rmSync(path.join(consumer.repoDir, '.git'), {
        recursive: true,
        force: true,
      });
      fs.mkdirSync(path.join(consumer.repoDir, ROUTE), { recursive: true });
      return { consumer };
    });

    when('[t0] a judge runs in it', () => {
      const result = useBeforeAll(async () =>
        runRhachetSkill({
          repo: 'bhuild',
          role: 'behaver',
          skill: 'route.ship.judge',
          args: `--mechanism 'fellable?' --stone 7.3.release --route ${ROUTE}`,
          repoDir: scene.consumer.repoDir,
          timeout: 60000,
        }),
      );

      then('it refuses, and says to run it inside the worktree of the route', () => {
        expect(result.exitCode).toEqual(2);
        expect(result.stderr).toContain(
          'route.ship.judge runs inside the git worktree of the route; run it from there',
        );
        expect(asSnappable(result)).toMatchSnapshot();
      });
    });
  });
});
