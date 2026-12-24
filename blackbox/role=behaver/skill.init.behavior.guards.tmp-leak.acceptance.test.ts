import { spawnSync } from 'child_process';
import * as fs from 'fs';
import { ConstraintError, MalfunctionError } from 'helpful-errors';
import * as path from 'path';
import { genTempDir, getError, given, then, useBeforeAll, when } from 'test-fns';

import { BHRAIN_CONSUMER_SLOT_ENV_KEY } from '../.test/infra/bhrainConsumerSlot';
import { getOneProbeReportDir } from './.test/probes/getOneProbeReportDir';
import { PROBE_REPORT_DIR_ENV_KEY } from './.test/probes/probeReportDirEnvKey';
import {
  asBuildFailedInAnotherWorkerMessage,
  asInitFailedMessage,
  asTemplateNotReadyMessage,
  asTemplateStepFailedMessage,
  awaitTemplateReady,
  findsertBhrainConsumerTemplate,
  runTemplateStep,
} from './.test/skill.init.behavior.guards.journey';

const DIR_PROBES = path.join(
  process.cwd(),
  'blackbox/role=behaver/.test/probes',
);

const MINUTES_CHILD_JEST_TIMEOUT = 8;

/**
 * .what = the env a child run gets: this env, less the keys that tie it to this run
 * .why = the child gets a clean env: no run id, no keep hatch, no slot from this
 *        run, so its stamp and its slot are its own
 */
const asProbeChildEnv = (input: { reportDir: string }): NodeJS.ProcessEnv => {
  const envKeysDropped = [
    'TEST_FNS_RUN',
    'TEST_FNS_KEEP',
    BHRAIN_CONSUMER_SLOT_ENV_KEY,
  ];
  const env = Object.fromEntries(
    Object.entries(process.env).filter(
      ([key]) => !envKeysDropped.includes(key),
    ),
  );
  return { ...env, [PROBE_REPORT_DIR_ENV_KEY]: input.reportDir };
};

/**
 * .what = runs the acceptance config as a child jest over the green and red probes
 * .why = the leak shows only after a whole run's own teardown has had its say, so
 *        the clamp reads the disk after the child exits
 */
const runProbesInChildJest = (input: { reportDir: string }) =>
  spawnSync(
    'npx',
    [
      'jest',
      '-c',
      './jest.acceptance.config.ts',
      '--forceExit',
      '--testMatch',
      path.join(DIR_PROBES, 'green.probe.ts'),
      path.join(DIR_PROBES, 'red.probe.ts'),
    ],
    {
      cwd: process.cwd(),
      env: asProbeChildEnv({ reportDir: input.reportDir }),
      encoding: 'utf-8',
      timeout: MINUTES_CHILD_JEST_TIMEOUT * 60 * 1000,
    },
  );

/**
 * .what = the message when the child jest could not run at all
 */
const asChildJestFailedMessage = (input: {
  reportDir: string;
  cause: string;
}): string =>
  [
    'the child jest could not run',
    `   ├─ report dir: ${input.reportDir}`,
    `   ├─ cause: ${input.cause}`,
    '   └─ fix: check that npx and jest run in this worktree, then rerun the clamp',
  ].join('\n');

/**
 * .what = the message when a probe left no readable report
 */
const asProbeReportAbsentMessage = (input: {
  reportDir: string;
  name: string;
  childStderr: string;
}): string =>
  [
    'the probe left no readable report',
    `   ├─ probe: ${input.name}`,
    `   ├─ report dir: ${input.reportDir}`,
    `   ├─ child stderr: ${input.childStderr.slice(0, 1000)}`,
    '   └─ fix: read the child stderr above; the probe died before it wrote its report',
  ].join('\n');

/**
 * .what = reads the report one probe wrote into the report dir
 * .why = the probe runs in the child jest, so its dirs are known to the parent only by this file
 */
const getOneProbeReport = (input: {
  reportDir: string;
  name: string;
  childStderr: string;
}): {
  template: string;
  scene: string;
  templateLiveAtReport: boolean;
  sceneLiveAtReport: boolean;
} => {
  try {
    return JSON.parse(
      fs.readFileSync(
        path.join(input.reportDir, `${input.name}.json`),
        'utf-8',
      ),
    );
  } catch (error: unknown) {
    throw new MalfunctionError(
      asProbeReportAbsentMessage({
        reportDir: input.reportDir,
        name: input.name,
        childStderr: input.childStderr,
      }),
      { cause: error instanceof Error ? error : undefined },
    );
  }
};

describe('skill.init.behavior.guards tmp-leak clamp', () => {
  given('[case1] a child acceptance run over a green and a red probe', () => {
    const outcome = useBeforeAll(async () => {
      const reportDir = genTempDir({ slug: 'tmp-leak-probe-report' });
      const child = runProbesInChildJest({ reportDir });

      // a child that never ran is no clamp: name why, rather than read a null
      if (child.error)
        throw new MalfunctionError(
          asChildJestFailedMessage({
            reportDir,
            cause: child.error.message,
          }),
          { cause: child.error },
        );
      const childStderr = child.stderr ?? '';
      return {
        reportDir,
        childStatus: child.status,
        childStderr,
        green: getOneProbeReport({ reportDir, name: 'green', childStderr }),
        red: getOneProbeReport({ reportDir, name: 'red', childStderr }),
      };
    });

    when('[t0] the child run exits', () => {
      then('the green probe passed and the red probe failed, as built', () => {
        // one suite failed, so the run exits non-zero; both probes did run
        expect(outcome.childStatus).not.toBe(0);
        expect(outcome.childStderr).toContain('PASS');
        expect(outcome.childStderr).toContain('FAIL');
      });

      then('each probe made its template and scene dirs, live at report time', () => {
        for (const report of [outcome.green, outcome.red]) {
          expect(report.templateLiveAtReport).toBe(true);
          expect(report.sceneLiveAtReport).toBe(true);
        }
      });

      then('the green probe left no template and no scene on disk', () => {
        expect(fs.existsSync(outcome.green.template)).toBe(false);
        expect(fs.existsSync(outcome.green.scene)).toBe(false);
      });

      then('the red probe left no template and no scene on disk', () => {
        expect(fs.existsSync(outcome.red.template)).toBe(false);
        expect(fs.existsSync(outcome.red.scene)).toBe(false);
      });
    });
  });

  given('[case2] a worker that has no slot in its env', () => {
    when('[t0] the template findsert runs', () => {
      // .note = the error rides inside an object: useBeforeAll hands back a proxy,
      //         which hides an Error's prototype and message
      const outcome = useBeforeAll(async () => {
        // .note = deliberate mutation: the env is the channel under test; it is restored below
        const slotSaved = process.env[BHRAIN_CONSUMER_SLOT_ENV_KEY];
        delete process.env[BHRAIN_CONSUMER_SLOT_ENV_KEY];
        try {
          return {
            error: await getError(() =>
              findsertBhrainConsumerTemplate({}, { install: null }),
            ),
          };
        } finally {
          if (slotSaved !== undefined)
            process.env[BHRAIN_CONSUMER_SLOT_ENV_KEY] = slotSaved;
        }
      });

      then('it fails fast with a ConstraintError, never a fallback dir', () => {
        expect(outcome.error).toBeInstanceOf(ConstraintError);
      });

      then('the error names the env key and the config that mints it', () => {
        expect(outcome.error.message).toContain(BHRAIN_CONSUMER_SLOT_ENV_KEY);
        expect(outcome.error.message).toContain('acceptance globalSetup');
        expect(outcome.error.message).toContain(
          'npm run test:acceptance:locally',
        );
        expect(outcome.error.message).toMatchSnapshot();
      });
    });
  });

  given('[case3] a probe that ran with no report dir in its env', () => {
    when('[t0] the probe reads its report dir', () => {
      const outcome = useBeforeAll(async () => {
        // .note = deliberate mutation: the env is the channel under test; it is restored below
        const dirSaved = process.env[PROBE_REPORT_DIR_ENV_KEY];
        delete process.env[PROBE_REPORT_DIR_ENV_KEY];
        try {
          return { error: await getError(() => getOneProbeReportDir()) };
        } finally {
          if (dirSaved !== undefined)
            process.env[PROBE_REPORT_DIR_ENV_KEY] = dirSaved;
        }
      });

      then('it fails fast with a ConstraintError that names the fix', () => {
        expect(outcome.error).toBeInstanceOf(ConstraintError);
        expect(outcome.error.message).toContain(PROBE_REPORT_DIR_ENV_KEY);
        expect(outcome.error.message).toMatchSnapshot();
      });
    });
  });

  given('[case4] an install step that fails', () => {
    when('[t0] the step runs in a scratch dir', () => {
      const outcome = useBeforeAll(async () => {
        const slot = genTempDir({ slug: 'tmp-leak-step-fail' });
        return {
          slot,
          error: await getError(() =>
            runTemplateStep(
              {
                step: 'a step that fails',
                command: `node -e "process.stderr.write('boom'); process.exit(1)"`,
                slot,
              },
              { env: null },
            ),
          ),
        };
      });

      then('it fails with a MalfunctionError that names the step and its stderr', () => {
        expect(outcome.error).toBeInstanceOf(MalfunctionError);
        expect(outcome.error.message).toContain('a step that fails');
        expect(outcome.error.message).toContain('boom');
        expect(outcome.error.message).toContain(outcome.slot);
        expect(
          outcome.error.message.split(outcome.slot).join('/slot'),
        ).toMatchSnapshot();
      });
    });
  });

  given('[case5] a template build that another worker claimed', () => {
    when('[t0] the claim is gone and no ready mark exists', () => {
      const outcome = useBeforeAll(async () => {
        const slot = genTempDir({ slug: 'tmp-leak-claim-gone' });
        return {
          slot,
          error: await getError(() =>
            awaitTemplateReady({
              readyPath: path.join(slot, '.ready'),
              claimDir: path.join(slot, '.claim'),
              timeoutMinutes: 1,
            }),
          ),
        };
      });

      then('it fails with a MalfunctionError that says the build failed elsewhere', () => {
        expect(outcome.error).toBeInstanceOf(MalfunctionError);
        expect(outcome.error.message).toContain('failed in another worker');
        expect(outcome.error.message).toContain(outcome.slot);
        expect(
          outcome.error.message.split(outcome.slot).join('/slot'),
        ).toMatchSnapshot();
      });
    });

    when('[t1] the claim stays and the wait runs out', () => {
      const outcome = useBeforeAll(async () => {
        const slot = genTempDir({ slug: 'tmp-leak-claim-stale' });
        fs.mkdirSync(path.join(slot, '.claim'));
        fs.writeFileSync(path.join(slot, '.claim', 'pid'), '4242');
        return {
          slot,
          error: await getError(() =>
            awaitTemplateReady({
              readyPath: path.join(slot, '.ready'),
              claimDir: path.join(slot, '.claim'),
              timeoutMinutes: 0,
            }),
          ),
        };
      });

      then('it fails with a MalfunctionError that names the claim and its pid', () => {
        expect(outcome.error).toBeInstanceOf(MalfunctionError);
        expect(outcome.error.message).toContain('was not ready within 0 minutes');
        expect(outcome.error.message).toContain('pid 4242');
        expect(
          outcome.error.message.split(outcome.slot).join('/slot'),
        ).toMatchSnapshot();
      });
    });
  });

  given('[case6] the failure trees, each at fixed inputs', () => {
    when('[t0] each message is built', () => {
      then('the install-step failure reads as built', () => {
        const message = asTemplateStepFailedMessage({
          slot: '/slot',
          step: 'npx pnpm install --ignore-scripts',
          stderr: 'ERR_PNPM_FETCH_404',
        });
        expect(message).toContain('slot: /slot');
        expect(message).toContain('step: npx pnpm install --ignore-scripts');
        expect(message).toContain('stderr: ERR_PNPM_FETCH_404');
        expect(message).toContain('fix:');
        expect(message).toContain('TEST_FNS_KEEP=1');
        expect(new MalfunctionError(message).message).toMatchSnapshot();
      });

      then('the build-failed-in-another-worker failure reads as built', () => {
        const message = asBuildFailedInAnotherWorkerMessage({ slot: '/slot' });
        expect(message).toContain('slot: /slot');
        expect(message).toContain('fix:');
        expect(message).toContain('TEST_FNS_KEEP=1');
        expect(new MalfunctionError(message).message).toMatchSnapshot();
      });

      then('the not-ready failure reads as built', () => {
        const message = asTemplateNotReadyMessage({
          slot: '/slot',
          claimDir: '/slot/.claim',
          pid: '4242',
          timeoutMinutes: 10,
        });
        expect(message).toContain('within 10 minutes');
        expect(message).toContain('claim: /slot/.claim, taken by pid 4242');
        expect(message).toContain('fix:');
        expect(new MalfunctionError(message).message).toMatchSnapshot();
      });

      then('the init-failed failure reads as built', () => {
        const message = asInitFailedMessage({
          scene: '/scene',
          code: 1,
          stderr: 'no such skill',
        });
        expect(message).toContain('scene: /scene');
        expect(message).toContain('stderr: no such skill');
        expect(message).toContain('fix:');
        expect(message).toContain('TEST_FNS_KEEP=1');
        expect(new MalfunctionError(message).message).toMatchSnapshot();
      });

      then('the child-jest failure reads as built', () => {
        const message = asChildJestFailedMessage({
          reportDir: '/report',
          cause: 'spawn npx ENOENT',
        });
        expect(message).toContain('report dir: /report');
        expect(message).toContain('cause: spawn npx ENOENT');
        expect(message).toContain('fix:');
        expect(new MalfunctionError(message).message).toMatchSnapshot();
      });

      then('the probe-report-absent failure reads as built', () => {
        const message = asProbeReportAbsentMessage({
          reportDir: '/report',
          name: 'green',
          childStderr: 'jest crashed',
        });
        expect(message).toContain('probe: green');
        expect(message).toContain('child stderr: jest crashed');
        expect(message).toContain('fix:');
        expect(new MalfunctionError(message).message).toMatchSnapshot();
      });
    });
  });
});
