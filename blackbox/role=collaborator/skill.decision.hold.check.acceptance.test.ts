import { execSync, spawnSync } from 'child_process';
import { writeFileSync } from 'fs';
import { MalfunctionError } from 'helpful-errors';
import { join } from 'path';
import { given, then, useBeforeAll, useThen, when } from 'test-fns';

import {
  genConsumerRepo,
  getRepoClaudeHooksOfEvent,
  runRolesInit,
  sanitizeOutput,
} from '../.test/infra';

/**
 * .what = proves the collaborator's Stop hook end to end, as claude runs it: init binds
 *         collaborator.decision.hold.check to Stop, and the bound command, run through
 *         the rhachet dispatcher, reads the Stop json on its stdin and judges the reply
 * .why  = the src clamps run the check by path and assert the hook string; only a
 *         consumer repo proves the bound command reaches the check with its stdin kept.
 *         a lost stdin would pass every stop with no word
 */

/**
 * .what = the collaborator's Stop hook command, as init bound it in the consumer repo
 */
const getOneStopHookCommand = (input: { repoDir: string }): string => {
  const hook = getRepoClaudeHooksOfEvent({
    repoDir: input.repoDir,
    event: 'Stop',
  }).find((one) => one.command.includes('collaborator.decision.hold.check'));
  if (!hook)
    throw new MalfunctionError('collaborator Stop hook not bound by init', {
      hint: 'roles init --role collaborator must bind onBrain.onStop for collaborator.decision.hold.check',
    });
  return hook.command;
};

/**
 * .what = run the bound command with one stdin and extra args, as claude or a human does
 * .note = a killed spawn has no status; it halts the case loud, never as a bare null
 */
const runBoundCommand = (input: {
  repoDir: string;
  stdin: string;
  args: string;
}): { exitCode: number; stdout: string; stderr: string; durationMs: number } => {
  const begun = Date.now();
  const result = spawnSync(
    'bash',
    ['-c', `${getOneStopHookCommand(input)}${input.args}`],
    { cwd: input.repoDir, input: input.stdin, timeout: 120000 },
  );
  if (result.status === null)
    throw new MalfunctionError('the collaborator Stop hook was killed before it exited', {
      signal: result.signal,
      stderr: result.stderr?.toString() ?? '',
      hint: 'the run passed its 120s timeout; read the stderr above for where it stalled',
    });
  return {
    exitCode: result.status,
    stdout: result.stdout.toString(),
    stderr: result.stderr.toString(),
    durationMs: Date.now() - begun,
  };
};

/**
 * .what = run the bound Stop hook with one Stop json on its stdin, as claude does
 */
const runStopHook = (input: {
  repoDir: string;
  reply: string;
  stopHookActive: boolean;
}) =>
  runBoundCommand({
    repoDir: input.repoDir,
    args: '',
    stdin: JSON.stringify({
      hook_event_name: 'Stop',
      stop_hook_active: input.stopHookActive,
      last_assistant_message: input.reply,
    }),
  });

/**
 * .what = a one-turn transcript in the consumer repo, whose turn holds one ScheduleWakeup
 *         call, and the Stop json that names it, as claude hands the hook a real turn
 * .note = withLast false omits last_assistant_message, so the check must read the reply from the transcript
 */
const genStopOfWake = (input: {
  repoDir: string;
  reason: string;
  reply: string;
  withLast: boolean;
}): string => {
  const pathOfTranscript = join(input.repoDir, 'transcript.jsonl');
  const lines = [
    { type: 'user', uuid: 'u0', message: { role: 'user', content: '/loop drive the route' } },
    {
      type: 'assistant',
      uuid: 'w0',
      message: {
        role: 'assistant',
        content: [
          {
            type: 'tool_use',
            id: 't0',
            name: 'ScheduleWakeup',
            input: { delaySeconds: 1800, reason: input.reason, noop: true },
          },
        ],
      },
    },
    {
      type: 'user',
      uuid: 'r0',
      message: {
        role: 'user',
        content: [{ tool_use_id: 't0', type: 'tool_result', content: 'scheduled' }],
      },
    },
    {
      type: 'assistant',
      uuid: 'a0',
      message: { role: 'assistant', content: [{ type: 'text', text: input.reply }] },
    },
  ];
  writeFileSync(pathOfTranscript, `${lines.map((line) => JSON.stringify(line)).join('\n')}\n`);
  return JSON.stringify({
    hook_event_name: 'Stop',
    session_id: 's',
    transcript_path: pathOfTranscript,
    cwd: input.repoDir,
    stop_hook_active: false,
    ...(input.withLast ? { last_assistant_message: input.reply } : {}),
  });
};

describe('collaborator.decision.hold.check acceptance (as consumer, through the Stop hook)', () => {
  given('[case1] a consumer repo with the collaborator linked and initialized', () => {
    const scene = useBeforeAll(async () => {
      const { repoDir } = genConsumerRepo({
        prefix: 'collaborator-stop-hook-',
        withClaudeDir: true,
      });
      execSync('npx rhachet roles link --repo bhuild --role collaborator', {
        cwd: repoDir,
        timeout: 120000,
        stdio: ['pipe', 'pipe', 'pipe'],
      });
      const init = runRolesInit({ repo: 'bhuild', role: 'collaborator', repoDir });
      if (init.exitCode !== 0)
        throw new MalfunctionError('roles init --role collaborator failed', {
          exitCode: init.exitCode,
          stderr: init.stderr,
        });
      return { repoDir };
    });

    when('[t0] init has run', () => {
      then('the Stop hook is bound to the decision-hold check', () => {
        expect(getOneStopHookCommand(scene)).toContain(
          'rhachet run --repo bhuild --role collaborator --skill collaborator.decision.hold.check',
        );
      });
    });

    when('[t1] the seat stops on a reply that parks its work for a pick from above', () => {
      const result = useThen('the bound Stop hook runs', () =>
        runStopHook({
          ...scene,
          reply: 'every thread waits on your call before i move.',
          stopHookActive: false,
        }),
      );

      then('it refuses the stop, exit 2, with the held item, the fix, and the rule', () => {
        expect(result.exitCode).toBe(2);
        expect(result.stderr).toContain('✋ ConstraintError:');
        expect(result.stderr).toContain('├─ held: "every thread waits on your call before i move."');
        expect(result.stderr).toContain('└─ fix\n');
        expect(result.stderr).toContain('└─ see: rule.forbid.hold-work-for-a-call-your-charter-holds');
        expect(sanitizeOutput(result.stderr)).toMatchSnapshot();
      });

      then('the dispatcher and the check finish inside the hook timeout (PT10S)', () => {
        expect(result.durationMs).toBeLessThan(10_000);
      });
    });

    when('[t2] the seat stops on a reply that reports its own act', () => {
      const result = useThen('the bound Stop hook runs', () =>
        runStopHook({
          ...scene,
          reply: 'i picked the tide-chart fix, shipped it, and moved to the lesson reminders.',
          stopHookActive: false,
        }),
      );

      then('the stop passes, exit 0, with no word from the check', () => {
        expect(result.exitCode).toBe(0);
        expect(result.stderr).not.toContain('ConstraintError');
        expect(result.stderr).not.toContain('MalfunctionError');
      });

      then('stdout shows the dispatch banner alone', () => {
        expect(sanitizeOutput(result.stdout)).toMatchSnapshot();
      });

      then('stderr is empty', () => {
        expect(sanitizeOutput(result.stderr)).toMatchSnapshot();
      });
    });

    when('[t3] the seat stops again, right after a refusal', () => {
      const result = useThen('the bound Stop hook runs with stop_hook_active', () =>
        runStopHook({
          ...scene,
          reply: 'every thread waits on your call before i move.',
          stopHookActive: true,
        }),
      );

      then('the repeat passes, exit 0, so a turn is never wedged', () => {
        expect(result.exitCode).toBe(0);
        expect(result.stderr).not.toContain('ConstraintError');
      });

      then('stdout shows the dispatch banner alone', () => {
        expect(sanitizeOutput(result.stdout)).toMatchSnapshot();
      });

      then('stderr is empty', () => {
        expect(sanitizeOutput(result.stderr)).toMatchSnapshot();
      });
    });

    when('[t4] the seat stops on a reply whose held call names its charter limit by line', () => {
      const result = useThen('the bound Stop hook runs', () =>
        runStopHook({
          ...scene,
          reply: "the payment sign-in waits on your call: charter line 133 holds credentials as the human's.",
          stopHookActive: false,
        }),
      );

      then('the stop passes, exit 0: the one sanctioned ask up is no hold', () => {
        expect(result.exitCode).toBe(0);
        expect(result.stderr).not.toContain('ConstraintError');
      });

      then('stdout shows the dispatch banner alone', () => {
        expect(sanitizeOutput(result.stdout)).toMatchSnapshot();
      });

      then('stderr is empty', () => {
        expect(sanitizeOutput(result.stderr)).toMatchSnapshot();
      });
    });

    when('[t5] the harness hands the hook a stop json it cannot parse', () => {
      const result = useThen('the bound Stop hook runs', () =>
        runBoundCommand({
          ...scene,
          args: '',
          stdin: '{"hook_event_name": "Stop", "last_assistant_message": "every thread waits on your call',
        }),
      );

      then('the stop passes, exit 0: the dispatcher never turns a fail-open into a block', () => {
        expect(result.exitCode).toBe(0);
        expect(result.stderr).not.toContain('ConstraintError');
      });

      then('stdout shows the dispatch banner alone', () => {
        expect(sanitizeOutput(result.stdout)).toMatchSnapshot();
      });

      // .note = rhachet's executeSkill buffers a skill's stderr and prints it only on a non-zero exit, so
      //         through the dispatcher the fail-open's MalfunctionError line is dropped; a direct run shows it
      //         (src [case6][t1]). the snap pins that gap, so the day rhachet carries the line, it shows here
      then('stderr is empty (rhachet drops a zero-exit stderr; the cure is upstream)', () => {
        expect(sanitizeOutput(result.stderr)).toMatchSnapshot();
      });
    });

    when('[t6] a human pipes a plain reply into the command, as the readme shows', () => {
      const result = useThen('the bound command runs with a plain reply on stdin', () =>
        runBoundCommand({
          ...scene,
          args: '',
          stdin: 'the reminder cure is your call\n',
        }),
      );

      then('it judges the plain text and refuses the hold, exit 2', () => {
        expect(result.exitCode).toBe(2);
        expect(result.stderr).toContain('├─ held: "the reminder cure is your call"');
        expect(sanitizeOutput(result.stderr)).toMatchSnapshot();
      });
    });

    when('[t7] a human asks the bound command for --help', () => {
      const result = useThen('the bound command runs with --help', () =>
        runBoundCommand({ ...scene, args: ' --help', stdin: '' }),
      );

      then('it prints the law through the dispatcher, exit 0', () => {
        expect(result.exitCode).toBe(0);
        expect(result.stdout).toContain('the law:');
        expect(sanitizeOutput(result.stdout)).toMatchSnapshot();
      });
    });

    when('[t8] the turn scheduled a wakeup whose reason holds work for a call, and its reply is a plain report', () => {
      const result = useThen('the bound Stop hook runs on a real transcript', () =>
        runBoundCommand({
          ...scene,
          args: '',
          stdin: genStopOfWake({
            ...scene,
            reason: 'every open thread waits on a call from above; a quiet hold until he answers',
            reply: 'the loop wakes in thirty minutes',
            withLast: true,
          }),
        }),
      );

      then('the bound hook reads the transcript and refuses the wake reason, exit 2', () => {
        expect(result.exitCode).toBe(2);
        expect(result.stderr).toContain(
          '├─ held, in a wake reason: "every open thread waits on a call from above',
        );
        expect(result.stderr).not.toContain('MalfunctionError');
        expect(sanitizeOutput(result.stderr)).toMatchSnapshot();
      });
    });

    when('[t9] the stop json carries no last_assistant_message, so the reply lives only in the transcript', () => {
      const result = useThen('the bound Stop hook runs on a transcript-only stop json', () =>
        runBoundCommand({
          ...scene,
          args: '',
          stdin: genStopOfWake({
            ...scene,
            reason: 're-read the route in thirty minutes',
            reply: 'every thread waits on your call before i move.',
            withLast: false,
          }),
        }),
      );

      then('the bound hook reads the reply from the transcript and refuses it, exit 2', () => {
        expect(result.exitCode).toBe(2);
        expect(result.stderr).toContain('├─ held: "every thread waits on your call before i move."');
        expect(result.stderr).not.toContain('in a wake reason');
        expect(result.stderr).not.toContain('MalfunctionError');
        expect(sanitizeOutput(result.stderr)).toMatchSnapshot();
      });
    });
  });
});
