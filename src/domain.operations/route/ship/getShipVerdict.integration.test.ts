import { ConstraintError } from 'helpful-errors';
import { getError, given, then, useThen, when } from 'test-fns';

import { execSync } from 'node:child_process';
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { asCascadeTextWithTask } from '../../radio/cli/asPushFromCascadeFile';
import { asShipVerdictOutput, LINE_WIDTH_MAX } from './asShipVerdictOutput';
import { getShipVerdict } from './getShipVerdict';

/** the reason counts the problems and the lines name them, so a test reads both */
const asVerdictText = (verdict: { reason: string; lines: string[] }): string =>
  [verdict.reason, ...verdict.lines].join('\n');

const genRepo = (input: { withBhrain: boolean }) => {
  const repo = mkdtempSync(join(tmpdir(), 'ship-judge-'));
  execSync('git init -q', { cwd: repo });
  execSync('git config user.email a@example.com', { cwd: repo });
  execSync('git config user.name a', { cwd: repo });
  if (input.withBhrain) {
    mkdirSync(join(repo, 'node_modules'));
    symlinkSync(
      join(process.cwd(), 'node_modules', 'rhachet-roles-bhrain'),
      join(repo, 'node_modules', 'rhachet-roles-bhrain'),
    );
  }
  const route = join(repo, '.behavior', 'v2026_01_01.sample');
  mkdirSync(join(route, '.cascades'), { recursive: true });
  return { repo, route };
};

const cascade = (input: { repo: string | null; task: string | null }) =>
  [
    '---',
    'from: self',
    `repo: ${input.repo ?? ''}`,
    `task: ${input.task ?? 'null'}`,
    '---',
    '# the lesson reminder sends twice',
    '',
    'where: the reminder job',
  ].join('\n');

describe('getShipVerdict', () => {
  given('[case1] a route with a cascade that is not sent', () => {
    const scene = genRepo({ withBhrain: true });
    writeFileSync(
      join(scene.route, '.cascades', 'CL001-reminder-twice.md'),
      cascade({ repo: 'sandpine/svc-lessons', task: null }),
    );

    when('[t0] dispatched? judges it', () => {
      const verdict = useThen('it judges once', async () =>
        getShipVerdict({
          mechanism: 'dispatched?',
          readQueue: () => false,
          ...scene,
        }),
      );

      then('it refuses and names the cascade', () => {
        expect(verdict.passed).toEqual(false);
        expect(asVerdictText(verdict)).toContain('CL001-reminder-twice');
      });

      then('its send line names a file that --from takes, as written', () => {
        const line = verdict.lines.find((text) =>
          text.startsWith('rhx radio.task.push --from '),
        );
        const path = (line ?? '').replace('rhx radio.task.push --from ', '');
        expect(path).toMatch(/(^|\/)C[LR]\d+-[^/]+\.md$/);
        expect(existsSync(join(scene.repo, path))).toEqual(true);
      });
    });
  });

  given('[case2] a route whose cascade is sent', () => {
    const scene = genRepo({ withBhrain: true });
    writeFileSync(
      join(scene.route, '.cascades', 'CL001-reminder-twice.md'),
      cascade({ repo: 'sandpine/svc-lessons', task: 'sandpine/svc-lessons#4' }),
    );

    when('[t0] dispatched? judges it and the task is found', () => {
      then('it passes', async () => {
        const verdict = await getShipVerdict({
          mechanism: 'dispatched?',
          readQueue: () => false,
          ...scene,
          readTask: () => 'found',
        });
        expect(verdict.passed).toEqual(true);
      });
    });

    when('[t1] the task reads as 404', () => {
      then('it says not found, or not visible to the login', async () => {
        const verdict = await getShipVerdict({
          mechanism: 'dispatched?',
          readQueue: () => false,
          ...scene,
          readTask: () => 'absent',
        });
        expect(verdict.passed).toEqual(false);
        expect(asVerdictText(verdict)).toContain(
          'not found, or not visible to',
        );
      });
    });

    when('[t2] github faults on the read', () => {
      then('it names the fault apart from a 404', async () => {
        const verdict = await getShipVerdict({
          mechanism: 'dispatched?',
          readQueue: () => false,
          ...scene,
          readTask: () => 'fault',
        });
        expect(verdict.passed).toEqual(false);
        expect(asVerdictText(verdict)).toContain('github faulted');
        expect(asVerdictText(verdict)).not.toContain('not found');
      });
    });
  });

  given(
    '[case3] a cascade sent by the push, as its write-back wrote it',
    () => {
      const scene = genRepo({ withBhrain: true });
      writeFileSync(
        join(scene.route, '.cascades', 'CL001-reminder-twice.md'),
        asCascadeTextWithTask({
          text: cascade({ repo: 'sandpine/svc-lessons', task: null }),
          task: 'sandpine/svc-lessons#12',
        }),
      );

      when('[t0] dispatched? judges it and the task is found', () => {
        const verdict = useThen('it judges once', async () =>
          getShipVerdict({
            mechanism: 'dispatched?',
            readQueue: () => false,
            ...scene,
            readTask: () => 'found',
          }),
        );

        then('it passes: the judge reads the task as the push wrote it', () => {
          expect(verdict.passed).toEqual(true);
        });
      });
    },
  );

  given('[case4] a cascade with no repo in its head', () => {
    const scene = genRepo({ withBhrain: true });
    writeFileSync(
      join(scene.route, '.cascades', 'CL001-reminder-twice.md'),
      cascade({ repo: null, task: 'sandpine/svc-lessons#4' }),
    );

    when('[t0] dispatched? judges it', () => {
      then('it refuses', async () => {
        const verdict = await getShipVerdict({
          mechanism: 'dispatched?',
          readQueue: () => false,
          ...scene,
        });
        expect(verdict.passed).toEqual(false);
        expect(asVerdictText(verdict)).toContain('no repo');
      });
    });
  });

  given('[case5] a repo whose bhrain lacks the readers', () => {
    const scene = genRepo({ withBhrain: false });

    when('[t0] any reader-bound judge runs', () => {
      then('it throws a refusal that names the upgrade', async () => {
        const error = await getShipVerdict({
          mechanism: 'dispatched?',
          readQueue: () => false,
          ...scene,
        }).catch((caught) => caught as Error);
        expect(String((error as Error).message)).toContain(
          'rhachet-roles-bhrain is not installed',
        );
      });
    });
  });

  given('[case6] a tree with an uncommitted path', () => {
    const scene = genRepo({ withBhrain: false });
    writeFileSync(join(scene.repo, 'a.txt'), 'x');

    when('[t0] fellable? judges it', () => {
      const verdict = useThen('it judges once', async () =>
        getShipVerdict({
          mechanism: 'fellable?',
          readQueue: () => false,
          ...scene,
        }),
      );

      then('it refuses', () => {
        expect(verdict.passed).toEqual(false);
        expect(asVerdictText(verdict)).toContain('uncommitted');
      });

      then('it names the fix: commit what is owed and push', () => {
        expect(asVerdictText(verdict)).toContain(
          'commit what is owed and push the branch, then run this judge again',
        );
      });
    });
  });

  given('[case7] a cascade whose task is a task of another repo', () => {
    const scene = genRepo({ withBhrain: true });
    writeFileSync(
      join(scene.route, '.cascades', 'CL001-reminder-twice.md'),
      cascade({ repo: 'sandpine/svc-lessons', task: 'sandpine/other#4' }),
    );

    when('[t0] dispatched? judges it, though the task reads as found', () => {
      then('it refuses and names the repo the head names', async () => {
        const verdict = await getShipVerdict({
          mechanism: 'dispatched?',
          readQueue: () => false,
          ...scene,
          readTask: () => 'found',
        });
        expect(verdict.passed).toEqual(false);
        expect(asVerdictText(verdict)).toContain('sandpine/svc-lessons');
      });
    });
  });

  given('[case8] a sent cascade and a task that waits in the radio', () => {
    const scene = genRepo({ withBhrain: true });
    writeFileSync(
      join(scene.route, '.cascades', 'CL001-reminder-twice.md'),
      cascade({ repo: 'sandpine/svc-lessons', task: 'sandpine/svc-lessons#4' }),
    );

    when('[t0] the queue has a task', () => {
      then('dispatched? refuses', async () => {
        const verdict = await getShipVerdict({
          mechanism: 'dispatched?',
          readQueue: () => true,
          ...scene,
          readTask: () => 'found',
        });
        expect(verdict.passed).toEqual(false);
        expect(asVerdictText(verdict)).toContain('radio queue');
      });
    });

    when('[t1] the queue cannot be read', () => {
      then('it fails closed, with the fix, and does not pass', async () => {
        const error = await getError(
          getShipVerdict({
            mechanism: 'dispatched?',
            ...scene,
            readTask: () => 'found',
          }),
        );
        expect(error).toBeInstanceOf(ConstraintError);
        expect((error as Error).message).toContain('could not be read');
      });
    });
  });

  given('[case9] a pull whose reviews gh cannot read', () => {
    const scene = genRepo({ withBhrain: true });

    when('[t0] pull-approved? judges it', () => {
      then('it fails closed, names the read, and does not pass', async () => {
        const error = await getError(
          getShipVerdict({
            mechanism: 'pull-approved?',
            readPull: () => ({ number: 891, body: '' }),
            ...scene,
          }),
        );
        expect(error).toBeInstanceOf(ConstraintError);
        expect((error as Error).message).toContain(
          'the reviews of the pull could not be read',
        );
      });
    });
  });

  given('[case10] a tree with a commit its upstream lacks', () => {
    const scene = genRepo({ withBhrain: false });
    const remote = mkdtempSync(join(tmpdir(), 'ship-remote-'));
    execSync('git init -q --bare', { cwd: remote });
    writeFileSync(join(scene.repo, 'a.txt'), 'x');
    execSync('git add a.txt && git commit -q -m first', { cwd: scene.repo });
    execSync(`git remote add origin ${remote}`, { cwd: scene.repo });
    execSync('git push -q -u origin HEAD', { cwd: scene.repo });
    writeFileSync(join(scene.repo, 'b.txt'), 'y');
    execSync('git add b.txt && git commit -q -m second', { cwd: scene.repo });

    when('[t0] fellable? judges it', () => {
      then('it refuses and names the unpushed commit', async () => {
        const verdict = await getShipVerdict({
          mechanism: 'fellable?',
          readQueue: () => false,
          ...scene,
        });
        expect(verdict.passed).toEqual(false);
        expect(asVerdictText(verdict)).toContain('unpushed');
      });
    });
  });

  given(
    '[case11] a tree whose only dirt is a tracked file of the own .route/',
    () => {
      const scene = genRepo({ withBhrain: false });
      const remote = mkdtempSync(join(tmpdir(), 'ship-remote-'));
      execSync('git init -q --bare', { cwd: remote });
      mkdirSync(join(scene.route, '.route'), { recursive: true });
      writeFileSync(join(scene.route, '.route', 'passage.jsonl'), 'a\n');
      execSync('git add -A && git commit -q -m first', { cwd: scene.repo });
      execSync(`git remote add origin ${remote}`, { cwd: scene.repo });
      execSync('git push -q -u origin HEAD', { cwd: scene.repo });
      // the first porcelain line starts with a space: ` M path`
      writeFileSync(join(scene.route, '.route', 'passage.jsonl'), 'a\nb\n');

      when('[t0] fellable? judges it', () => {
        then('it passes, since the own .route/ is passed over', async () => {
          const verdict = await getShipVerdict({
            mechanism: 'fellable?',
            readQueue: () => false,
            ...scene,
          });
          expect(verdict.passed).toEqual(true);
        });
      });
    },
  );

  given('[case12] a branch that was never pushed', () => {
    const scene = genRepo({ withBhrain: false });
    writeFileSync(join(scene.repo, 'a.txt'), 'x');
    execSync('git add a.txt && git commit -q -m first', { cwd: scene.repo });

    when('[t0] fellable? judges it', () => {
      then('it refuses, since the branch is not on its remote', async () => {
        const verdict = await getShipVerdict({
          mechanism: 'fellable?',
          readQueue: () => false,
          ...scene,
        });
        expect(verdict.passed).toEqual(false);
        expect(asVerdictText(verdict)).toContain('is not on origin yet');
      });
    });
  });

  given(
    '[case13] a branch cut from main that tracks main, and was pushed by its own name',
    () => {
      const scene = genRepo({ withBhrain: false });
      const remote = mkdtempSync(join(tmpdir(), 'ship-remote-'));
      execSync('git init -q --bare', { cwd: remote });
      writeFileSync(join(scene.repo, 'a.txt'), 'x');
      execSync('git add a.txt && git commit -q -m first', { cwd: scene.repo });
      const trunk = execSync('git rev-parse --abbrev-ref HEAD', {
        cwd: scene.repo,
      })
        .toString()
        .trim();
      execSync(`git remote add origin ${remote}`, { cwd: scene.repo });
      execSync('git push -q -u origin HEAD', { cwd: scene.repo });
      execSync('git checkout -q -b feat-sample', { cwd: scene.repo });
      writeFileSync(join(scene.repo, 'b.txt'), 'y');
      execSync('git add b.txt && git commit -q -m second', { cwd: scene.repo });
      // the push by ref of a commit tool: it sets no upstream, so the branch still tracks main
      execSync('git push -q origin feat-sample', { cwd: scene.repo });
      execSync(`git branch -q --set-upstream-to=origin/${trunk}`, {
        cwd: scene.repo,
      });

      when('[t0] fellable? judges it', () => {
        then(
          'it passes, since the branch sits on its own remote name',
          async () => {
            const verdict = await getShipVerdict({
              mechanism: 'fellable?',
              readQueue: () => false,
              ...scene,
            });
            expect(asVerdictText(verdict)).toContain(
              'the tree is committed and pushed',
            );
            expect(verdict.passed).toEqual(true);
          },
        );
      });

      when('[t1] a commit follows that is not pushed', () => {
        then('it refuses and names the unpushed commit', async () => {
          writeFileSync(join(scene.repo, 'c.txt'), 'z');
          execSync('git add c.txt && git commit -q -m third', {
            cwd: scene.repo,
          });
          const verdict = await getShipVerdict({
            mechanism: 'fellable?',
            readQueue: () => false,
            ...scene,
          });
          expect(verdict.passed).toEqual(false);
          expect(asVerdictText(verdict)).toContain('unpushed');
        });
      });
    },
  );

  given('[case14] a route with an unruled one-way call', () => {
    const scene = genRepo({ withBhrain: true });
    mkdirSync(join(scene.route, '.fulcrums'));
    writeFileSync(
      join(
        scene.route,
        '.fulcrums',
        'inventory.of=fulcrums.case=F012-reminder.md',
      ),
      '---\nrework: clean\nrevoke: one-way\nconfidence: 95%\nverdict: null\n---\n# send the reminder twice\n',
    );

    when('[t0] the pull does not name it', () => {
      then(
        'flagged? refuses and prints the set command on its own line',
        async () => {
          const verdict = await getShipVerdict({
            mechanism: 'flagged?',
            ...scene,
            readPull: () => ({ number: 891, body: '## what\n\nthe gain' }),
          });
          expect(verdict.passed).toEqual(false);
          expect(asVerdictText(verdict)).toContain('F012');
          expect(verdict.lines).toContain(
            'rhx git.pull.description.set --which 891 --mode apply --from .behavior/v2026_01_01.sample/.route/6.preship.description.md',
          );
        },
      );
    });

    when('[t1] the pull names it under calls to check', () => {
      then('flagged? passes', async () => {
        const verdict = await getShipVerdict({
          mechanism: 'flagged?',
          ...scene,
          readPull: () => ({
            number: 891,
            body: '## calls to check\n\n- [F012] send the reminder twice\n',
          }),
        });
        expect(verdict.passed).toEqual(true);
      });
    });
  });

  given('[case15] a dropped cascade with a why and no repo', () => {
    const scene = genRepo({ withBhrain: true });
    writeFileSync(
      join(scene.route, '.cascades', 'CL001-reminder-twice.md'),
      cascade({ repo: null, task: 'dropped. the reminder was cut' }),
    );

    when('[t0] dispatched? judges it', () => {
      then('it passes, since a drop is never sent', async () => {
        const verdict = await getShipVerdict({
          mechanism: 'dispatched?',
          readQueue: () => false,
          ...scene,
        });
        expect(verdict.passed).toEqual(true);
      });
    });
  });

  given('[case16] a sent CR that two upheld disputes cite', () => {
    const scene = genRepo({ withBhrain: true });
    mkdirSync(join(scene.route, '.fulcrums'));
    writeFileSync(
      join(scene.route, '.cascades', 'CR001-owner.md'),
      cascade({ repo: 'sandpine/svc-lessons', task: 'sandpine/svc-lessons#4' }),
    );
    writeFileSync(
      join(scene.route, '.fulcrums', 'inventory.of=fulcrums.case=F001-a.md'),
      '---\nverdict: null\n---\n- orphaned: no. .cascades/CR001-owner.md\n',
    );
    writeFileSync(
      join(scene.route, '.fulcrums', 'inventory.of=fulcrums.case=F002-b.md'),
      '---\nverdict: null\n---\n- orphaned: no. .cascades/CR001-owner.md\n',
    );

    when('[t0] dispatched? judges it', () => {
      then('it passes, since a sent CR waits on no dispute', async () => {
        const verdict = await getShipVerdict({
          mechanism: 'dispatched?',
          readQueue: () => false,
          ...scene,
          readTask: () => 'found',
        });
        expect(verdict.passed).toEqual(true);
      });
    });
  });

  given('[case17] answers that name cascade files', () => {
    const scene = genRepo({ withBhrain: true });
    mkdirSync(join(scene.route, '.fulcrums'));
    writeFileSync(
      join(scene.route, '.cascades', 'CR001-owner.md'),
      cascade({
        repo: 'sandpine/svc-lessons',
        task: 'dropped. the disputes fell',
      }),
    );
    writeFileSync(
      join(scene.route, '.fulcrums', 'inventory.of=fulcrums.case=F001-a.md'),
      '---\nverdict: null\n---\n- orphaned: no. .cascades/CR001-owner.md\n',
    );
    writeFileSync(
      join(scene.route, '.fulcrums', 'inventory.of=fulcrums.case=F002-b.md'),
      '---\nverdict: overturned\n---\n- orphaned: no. .cascades/CR001-owner.md\n- also .cascades/CL009-gone.md\n',
    );

    when(
      '[t0] one answer names a file that is gone, and a CR is cited twice',
      () => {
        then('dispatched? names both problems', async () => {
          const verdict = await getShipVerdict({
            mechanism: 'dispatched?',
            readQueue: () => false,
            ...scene,
            readTask: () => 'found',
          });
          expect(verdict.passed).toEqual(false);
          const text = [verdict.reason, ...verdict.lines].join('\n');
          expect(text).toContain('CL009-gone.md is gone');
          expect(text).toContain('CR001-owner.md is named by 2 disputes');
        });
      },
    );
  });

  given('[case18] a verdict', () => {
    when('[t0] it is rendered', () => {
      then('reason follows passed, and no line overflows', () => {
        const out = asShipVerdictOutput({
          mechanism: 'dispatched?',
          verdict: {
            passed: false,
            reason: 'a cascade is not sent',
            lines: [],
          },
        });
        expect(out.indexOf('passed: false')).toBeLessThan(
          out.indexOf('reason:'),
        );
        for (const line of out.split('\n'))
          expect(line.length).toBeLessThanOrEqual(LINE_WIDTH_MAX);
      });

      then('the refusal with a command, and the pass, are snapped', () => {
        const refusal = asShipVerdictOutput({
          mechanism: 'flagged?',
          verdict: {
            passed: false,
            reason: 'the pull does not name: F012',
            lines: [
              '',
              'rhx git.pull.description.set --which 891 --mode apply --from .route/6.preship.description.md',
            ],
          },
        });
        expect(refusal).toContain('passed: false');
        expect(refusal).toContain('the pull does not name: F012');
        expect(refusal).toContain('rhx git.pull.description.set --which 891');
        expect(refusal).toMatchSnapshot();

        const pass = asShipVerdictOutput({
          mechanism: 'fellable?',
          verdict: {
            passed: true,
            reason: 'the tree is committed and pushed',
            lines: [],
          },
        });
        expect(pass).toContain('passed: true');
        expect(pass).toContain('the tree is committed and pushed');
        expect(pass).toMatchSnapshot();
      });
    });
  });

  given(
    '[case19] a route with no owed call, and a cascade not yet sent',
    () => {
      const scene = genRepo({ withBhrain: true });
      writeFileSync(
        join(scene.route, '.cascades', 'CL001-reminder-twice.md'),
        cascade({ repo: 'sandpine/svc-lessons', task: null }),
      );

      when('[t0] flagged? judges it, before the release', () => {
        const verdict = useThen('it judges once', async () =>
          getShipVerdict({
            mechanism: 'flagged?',
            ...scene,
            readPull: () => ({ number: 891, body: '## what\n\nthe gain' }),
          }),
        );

        then('it passes: no call is owed', () => {
          expect(verdict.passed).toEqual(true);
          expect(verdict.reason).toEqual('no unsure or one-way call is owed');
        });

        then('an unsent cascade blocks naught before the release', () => {
          expect(asVerdictText(verdict)).not.toContain('CL001');
        });
      });
    },
  );

  given('[case20] a route with no .cascades/ dir', () => {
    const scene = genRepo({ withBhrain: true });
    rmSync(join(scene.route, '.cascades'), { recursive: true });

    when('[t0] dispatched? judges it', () => {
      const verdict = useThen('it judges once', async () =>
        getShipVerdict({
          mechanism: 'dispatched?',
          readQueue: () => false,
          ...scene,
        }),
      );

      then('it passes: no cascade is owed', () => {
        expect(verdict.passed).toEqual(true);
      });
    });
  });

  given('[case21] a cascade dropped with no why', () => {
    const scene = genRepo({ withBhrain: true });
    writeFileSync(
      join(scene.route, '.cascades', 'CL001-reminder-twice.md'),
      cascade({ repo: 'sandpine/svc-lessons', task: 'dropped.' }),
    );

    when('[t0] dispatched? judges it', () => {
      const verdict = useThen('it judges once', async () =>
        getShipVerdict({
          mechanism: 'dispatched?',
          readQueue: () => false,
          ...scene,
        }),
      );

      then('it refuses and names the drop that lacks a why', () => {
        expect(verdict.passed).toEqual(false);
        expect(asVerdictText(verdict)).toContain(
          'CL001-reminder-twice: dropped with no why',
        );
      });
    });
  });

  given('[case22] a tree with a task that waits in the radio queue', () => {
    const scene = genRepo({ withBhrain: false });
    writeFileSync(join(scene.repo, 'a.txt'), 'x');

    when('[t0] fellable? judges it', () => {
      const verdict = useThen('it judges once', async () =>
        getShipVerdict({
          mechanism: 'fellable?',
          readQueue: () => true,
          ...scene,
        }),
      );

      then('it names the queued task beside the dirt', () => {
        expect(verdict.passed).toEqual(false);
        expect(verdict.reason).toContain('a task waits in the radio queue');
        expect(verdict.reason).toContain('uncommitted');
      });
    });
  });
});
