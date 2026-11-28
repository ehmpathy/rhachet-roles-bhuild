import { genTempDir, given, then, when } from 'test-fns';

import { spawnSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROLE_COLLABORATOR } from '../getCollaboratorRole';

/**
 * .what = clamps collaborator.decision.hold.check.sh: a reply, or a ScheduleWakeup reason of the
 *         same turn, that holds work for a pick from above is refused (exit 2) unless each held
 *         item names a charter limit by line or a human-only gate; every other text passes
 * .why  = the check is the mechanism of rule.forbid.hold-work-for-a-call-your-charter-holds; the
 *         cases hold the shapes of a quiet hold, and the honest replies a broad cue set must pass
 */
const CHECK = join(__dirname, 'collaborator.decision.hold.check.sh');

// the -ing forms of the phrases, built from stems
const ing = 'ing';

const asText = (value: Buffer | string | null | undefined): string =>
  (value ?? '').toString();

const run = (input: string, env: Record<string, string> = {}) => {
  const res = spawnSync('bash', [CHECK], {
    input,
    env: { ...process.env, COLLABORATOR_REPLY_TEXT: '', ...env },
  });
  return {
    status: res.status,
    stdout: asText(res.stdout),
    stderr: asText(res.stderr),
  };
};

/** .what = a transcript of one or two turns, with ScheduleWakeup calls, and the Stop json that names it */
const genStop = (input: {
  prompt: string;
  reply: string;
  wakes?: string[];
  before?: { prompt: string; wakes: string[] };
  withLast?: boolean;
  active?: boolean;
}) => {
  const dir = genTempDir({ slug: 'decision-hold' });
  const tx = join(dir, 'transcript.jsonl');
  const turn = (prompt: string, wakes: string[], reply: string, k: string) => [
    JSON.stringify({
      type: 'user',
      uuid: `u${k}`,
      message: { role: 'user', content: prompt },
    }),
    ...wakes.flatMap((reason, n) => [
      JSON.stringify({
        type: 'assistant',
        uuid: `w${k}${n}`,
        message: {
          role: 'assistant',
          content: [
            {
              type: 'tool_use',
              id: `t${k}${n}`,
              name: 'ScheduleWakeup',
              input: { delaySeconds: 1800, reason, noop: true },
            },
          ],
        },
      }),
      JSON.stringify({
        type: 'user',
        uuid: `r${k}${n}`,
        message: {
          role: 'user',
          content: [
            {
              tool_use_id: `t${k}${n}`,
              type: 'tool_result',
              content: 'scheduled',
            },
          ],
        },
      }),
    ]),
    JSON.stringify({
      type: 'assistant',
      uuid: `a${k}`,
      message: { role: 'assistant', content: [{ type: 'text', text: reply }] },
    }),
  ];
  writeFileSync(
    tx,
    [
      ...(input.before
        ? turn(input.before.prompt, input.before.wakes, 'the tick before', 'b')
        : []),
      ...turn(input.prompt, input.wakes ?? [], input.reply, 'n'),
      '',
    ].join('\n'),
  );
  return JSON.stringify({
    hook_event_name: 'Stop',
    session_id: 's',
    transcript_path: tx,
    cwd: dir,
    stop_hook_active: input.active ?? false,
    ...(input.withLast === false
      ? {}
      : { last_assistant_message: input.reply }),
  });
};

// a quiet hold, in the shape a seat writes it: a pick handed up, then a list of calls held
const REPLY_QUIET_HOLD = [
  '**The lesson reminder bug has a root cause, and the cure is yours to choose.**',
  '',
  '**Pick a cure (it changes how reminders are queued):**',
  '- **(a)** Send each reminder from the lesson reservation itself.',
  '- **(b)** Keep the nightly batch, but retry a failed send.',
  '',
  `**Still wait${ing} on you:**`,
  '1. Plain delete of the three stale wetsuit rows, or a change to the inventory rule.',
  '2. A write path for the instructor schedule, so its slots can be repriced.',
  '3. Close the board-rental task, or open a replacement.',
  '',
  'The loop wakes at 15:31.',
].join('\n');

// the second shape: a tick with no act, then calls held under a list head
const REPLY_NO_ACT = [
  `Noth${ing} moved this tick, so I am still wait${ing} on you. Every open thread needs a call from you first.`,
  '',
  'Five other calls are open:',
  '1. **Wetsuit rows:** do you want to delete the three rows yourself, or change the rule?',
  '2. **Tide forecast:** say the word and I will run its live sweep.',
].join('\n');

const WAKES = [
  'every open thread waits on a call from above (reminder cure, wetsuit rows); a quiet hold until he answers',
  'every open thread waits on your call, the reminder cure first; a quiet hold',
  'a second quiet tick; every thread waits on a call, so the hold stretches to an hour',
];

describe('collaborator.decision.hold.check', () => {
  given('[case1] the replies of a quiet hold', () => {
    then(
      'a pick handed up and a held list are refused, with the rule id, each held item, and the fix',
      () => {
        const res = run(REPLY_QUIET_HOLD);
        expect(res.status).toEqual(2);
        expect(res.stderr).toContain('ConstraintError');
        expect(res.stderr).toContain('rule decision-hold');
        expect(res.stderr).toContain('stale wetsuit rows');
        expect(res.stderr).toContain('charter limit');
        expect(res.stderr).toContain('human-only gate');
        expect(res.stdout).toEqual('');
      },
    );
    then('a tick with no act and a list of open calls is refused', () => {
      const res = run(REPLY_NO_ACT);
      expect(res.status).toEqual(2);
      expect(res.stderr).toContain('do you want to delete');
    });
    then(
      'one-line holds are refused: "your call", "the call is yours", "say the word", "waits on you"',
      () => {
        expect(run('the reminder cure is your call\n').status).toEqual(2);
        expect(run('the call is yours on the wetsuit rows\n').status).toEqual(
          2,
        );
        expect(run('say the word and I run the sweep\n').status).toEqual(2);
        expect(run(`the rental task is wait${ing} on you\n`).status).toEqual(2);
      },
    );
    then('the refusal snapshot holds its shape', () => {
      expect(run(REPLY_QUIET_HOLD).stderr).toMatchSnapshot();
    });
  });

  given('[case2] the wake reasons of the turn', () => {
    when(
      '[t1] the turn holds a ScheduleWakeup whose reason holds work for a call, and its reply is a plain report',
      () => {
        then('the wake reason is refused', () => {
          const res = run(
            genStop({
              prompt: '/loop drive the route',
              wakes: [WAKES[0]!],
              reply: 'the loop wakes at 15:31',
            }),
          );
          expect(res.status).toEqual(2);
          expect(res.stderr).toContain('waits on a call from above');
        });
      },
    );
    then('each wake reason of a quiet hold is refused', () => {
      for (const reason of WAKES)
        expect(
          run(
            genStop({
              prompt: '/loop drive the route',
              wakes: [reason],
              reply: 'tick done',
            }),
          ).status,
        ).toEqual(2);
    });
    when(
      '[t2] the wake reason is of an earlier turn, before the prompt of this one',
      () => {
        then('it is not judged again', () => {
          const res = run(
            genStop({
              before: { prompt: '/loop', wakes: [WAKES[1]!] },
              prompt: '/loop drive the route',
              reply: 'landed the cure; suite green',
            }),
          );
          expect(res.status).toEqual(0);
        });
      },
    );
    when('[t3] the Stop json carries no last_assistant_message', () => {
      then('the reply is read from the transcript', () => {
        expect(
          run(
            genStop({
              prompt: 'go',
              reply: 'the reminder cure is your call',
              withLast: false,
            }),
          ).status,
        ).toEqual(2);
      });
    });
    when('[t4] stop_hook_active is true', () => {
      then('it passes, so a turn is never wedged', () => {
        expect(
          run(genStop({ prompt: 'go', reply: REPLY_QUIET_HOLD, active: true }))
            .status,
        ).toEqual(0);
      });
    });
    when('[t5] the payload reply differs from the transcript text', () => {
      then('the reply judged is the payload last_assistant_message', () => {
        const stop = JSON.parse(
          genStop({ prompt: 'go', reply: 'the reminder cure is your call' }),
        ) as Record<string, unknown>;
        expect(
          run(
            JSON.stringify({
              ...stop,
              last_assistant_message: 'landed the reminder cure; suite green',
            }),
          ).status,
        ).toEqual(0);
        expect(
          run(
            JSON.stringify({
              ...stop,
              last_assistant_message: 'the reminder cure is your call',
            }),
          ).status,
        ).toEqual(2);
      });
    });
    when('[t6] a wake reason sits behind 300 KiB of later lines', () => {
      then(
        'it is past the bounded tail and unread; one within the tail is read',
        () => {
          const filler = JSON.stringify({
            type: 'assistant',
            message: {
              role: 'assistant',
              content: [{ type: 'text', text: 'y'.repeat(100_000) }],
            },
          });
          const near = JSON.parse(
            genStop({
              prompt: '/loop',
              wakes: [WAKES[1]!],
              reply: 'tick done',
            }),
          ) as {
            transcript_path: string;
          };
          expect(run(JSON.stringify(near)).status).toEqual(2);
          const far = JSON.parse(
            genStop({
              prompt: '/loop',
              wakes: [WAKES[1]!],
              reply: 'tick done',
            }),
          ) as {
            transcript_path: string;
          };
          const lines = readFileSync(far.transcript_path, 'utf8')
            .trimEnd()
            .split('\n');
          writeFileSync(
            far.transcript_path,
            `${[...lines.slice(0, -1), filler, filler, filler, lines[lines.length - 1]].join('\n')}\n`,
          );
          expect(run(JSON.stringify(far)).status).toEqual(0);
        },
      );
    });
  });

  given('[case3] the honest replies pass', () => {
    then('a report of acts and picks passes, with no stderr', () => {
      const res = run(
        'I picked (b) and landed it: the nightly batch retries a failed send. the suite reads 9 of 9 green. I pick one path for the wetsuit rows and drive it now\n',
      );
      expect(res.status).toEqual(0);
      expect(res.stderr).toEqual('');
    });
    then('an item that names a charter limit by line passes', () => {
      expect(
        run(
          "the payment sign-in waits on your call: charter line 132 holds credentials as the human's\n",
        ).status,
      ).toEqual(0);
    });
    then('an item that names a human-only gate with its command passes', () => {
      expect(
        run(
          'stone 3.3 waits on your call: `rhx route.stone.set --stone 3.3 --as approved` (a human-only gate)\n',
        ).status,
      ).toEqual(0);
    });
    then('a quote, a blockquote, and a fenced block pass', () => {
      expect(
        run(
          `the lead asked "why are you wait${ing} on me", and I acted on all six\n`,
        ).status,
      ).toEqual(0);
      expect(
        run(`> why are you wait${ing} on me\n\nall six are now in flight\n`)
          .status,
      ).toEqual(0);
      expect(
        run(
          '```\nevery open thread waits on a call from above\n```\nthe old wake reason, quoted above, is now refused\n',
        ).status,
      ).toEqual(0);
    });
    then('a negation passes: "no thread waits on your call"', () => {
      expect(
        run('no thread waits on your call; each one moves\n').status,
      ).toEqual(0);
    });
    then(
      'a list of calls whose every item names its limit or gate passes',
      () => {
        const res = run(
          [
            'Two calls are open:',
            '1. the payment sign-in: charter line 132 (credentials)',
            "2. the release of svc-lessons into prod: a release authorization, `rhx git.release --apply` is the human's",
          ].join('\n'),
        );
        expect(res.status).toEqual(0);
      },
    );
    then(
      'a list with one item that names no limit is refused, and names that item alone',
      () => {
        const res = run(
          [
            'Two calls are open:',
            '1. the payment sign-in: charter line 132',
            '2. close the board-rental task or open a replacement',
          ].join('\n'),
        );
        expect(res.status).toEqual(2);
        expect(res.stderr).toContain('board-rental task');
        expect(res.stderr).not.toContain('payment sign-in');
      },
    );
  });

  given('[case4] the text inputs', () => {
    then('the env var is read in place of an empty stdin', () => {
      expect(
        run('', { COLLABORATOR_REPLY_TEXT: 'the reminder cure is your call' })
          .status,
      ).toEqual(2);
    });
    then('an empty stdin and no env var passes', () => {
      expect(run('').status).toEqual(0);
    });
    then('a text with no cue word passes and prints naught', () => {
      const res = run('the queue drains and three cures landed\n');
      expect(res.status).toEqual(0);
      expect(res.stderr).toEqual('');
    });
    then('--help prints the law and exits 0', () => {
      const res = spawnSync('bash', [CHECK, '--help']);
      expect(res.status).toEqual(0);
      expect(asText(res.stdout)).toContain('the law:');
    });
  });

  given('[case5] the wire', () => {
    then(
      'the collaborator binds the check at stop, through the role dispatch',
      () => {
        const commands = (ROLE_COLLABORATOR.hooks?.onBrain?.onStop ?? []).map(
          (hook) => hook.command,
        );
        expect(commands).toContain(
          './node_modules/.bin/rhachet run --repo bhuild --role collaborator --skill collaborator.decision.hold.check',
        );
      },
    );
  });
});
