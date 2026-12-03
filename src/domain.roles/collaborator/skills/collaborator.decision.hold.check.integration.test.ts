import { genTempDir, given, then, useThen, when } from 'test-fns';

import { spawnSync } from 'node:child_process';
import { readFileSync, symlinkSync, writeFileSync } from 'node:fs';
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

/**
 * .what = the absolute path of one host tool
 * .why  = a case that narrows the PATH must still spawn bash and hand the check its forks
 */
const getPathOfTool = (input: { tool: string }): string =>
  asText(spawnSync('bash', ['-c', `command -v ${input.tool}`]).stdout).trim();

const BASH = getPathOfTool({ tool: 'bash' });

/**
 * .what = runs the check with one text on stdin, and an env laid over the host's
 */
const run = (input: { text: string; env?: Record<string, string> }) => {
  const res = spawnSync(BASH, [CHECK], {
    input: input.text,
    env: { ...process.env, COLLABORATOR_REPLY_TEXT: '', ...input.env },
  });
  return {
    status: res.status,
    stdout: asText(res.stdout),
    stderr: asText(res.stderr),
  };
};

/**
 * .what = the transcript lines of one turn: its prompt, a ScheduleWakeup per wake reason, its reply
 */
const genTurnLines = (input: {
  prompt: string;
  wakes: string[];
  reply: string;
  key: string;
}): string[] => [
  JSON.stringify({
    type: 'user',
    uuid: `u${input.key}`,
    message: { role: 'user', content: input.prompt },
  }),
  ...input.wakes.flatMap((reason, n) => [
    JSON.stringify({
      type: 'assistant',
      uuid: `w${input.key}${n}`,
      message: {
        role: 'assistant',
        content: [
          {
            type: 'tool_use',
            id: `t${input.key}${n}`,
            name: 'ScheduleWakeup',
            input: { delaySeconds: 1800, reason, noop: true },
          },
        ],
      },
    }),
    JSON.stringify({
      type: 'user',
      uuid: `r${input.key}${n}`,
      message: {
        role: 'user',
        content: [
          {
            tool_use_id: `t${input.key}${n}`,
            type: 'tool_result',
            content: 'scheduled',
          },
        ],
      },
    }),
  ]),
  JSON.stringify({
    type: 'assistant',
    uuid: `a${input.key}`,
    message: {
      role: 'assistant',
      content: [{ type: 'text', text: input.reply }],
    },
  }),
];

/**
 * .what = a transcript of one or two turns, with ScheduleWakeup calls, and the Stop json that names it
 * .note = a fixture builder: each absent field takes the shape most cases want, set in the body
 */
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
  writeFileSync(
    tx,
    [
      ...(input.before
        ? genTurnLines({
            prompt: input.before.prompt,
            wakes: input.before.wakes,
            reply: 'the tick before',
            key: 'b',
          })
        : []),
      ...genTurnLines({
        prompt: input.prompt,
        wakes: input.wakes ?? [],
        reply: input.reply,
        key: 'n',
      }),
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
    when('[t0] the reply hands a pick up and holds a list of calls', () => {
      const res = useThen('the check reads the reply', () =>
        run({ text: REPLY_QUIET_HOLD }),
      );
      then(
        'it is refused, with each held item, the fix, and the rule it enforces',
        () => {
          expect(res.status).toEqual(2);
          expect(res.stderr).toContain('ConstraintError');
          expect(res.stderr).toContain(
            '└─ see: rule.forbid.hold-work-for-a-call-your-charter-holds',
          );
          expect(res.stderr).toContain('stale wetsuit rows');
          expect(res.stderr).toContain('charter limit');
          expect(res.stderr).toContain('human-only gate');
          expect(res.stdout).toEqual('');
        },
      );
      then(
        'each held row reads as plain words: no list marker, no markdown bold',
        () => {
          expect(res.stderr).toContain(
            '├─ held: "Plain delete of the three stale wetsuit rows',
          );
          expect(res.stderr).not.toContain('**');
          expect(res.stderr).not.toContain('held: "- ');
          expect(res.stderr).not.toContain('held: "1. ');
        },
      );
      then(
        'the fix renders as a tree: one child per line, no bare wrap',
        () => {
          // every line below the fix label is a branch of it, or of its one nested group
          const lines = res.stderr.split('\n');
          const linesOfFix = lines
            .slice(lines.indexOf('   └─ fix') + 1)
            .filter((line) => line.length > 0);
          expect(lines).toContain('   └─ fix');
          expect(linesOfFix.length).toBeGreaterThan(0);
          linesOfFix.map((line) =>
            expect({
              line,
              isBranch: /^ {6}(├─|└─|│ {2}(├─|└─)|│ {5}└─) /.test(line),
            }).toEqual({
              line,
              isBranch: true,
            }),
          );
        },
      );
      then('the refusal snapshot holds its shape', () => {
        expect(res.stderr).toMatchSnapshot();
      });
    });
    when(
      '[t1] the reply is a tick with no act and a list of open calls',
      () => {
        const res = useThen('the check reads the reply', () =>
          run({ text: REPLY_NO_ACT }),
        );
        then('it is refused, and names the held call', () => {
          expect(res.status).toEqual(2);
          expect(res.stderr).toContain('do you want to delete');
        });
        then('the list-head refusal snapshot holds its shape', () => {
          expect(res.stderr).toMatchSnapshot();
        });
      },
    );
    when(
      '[t2] the reply is a one-line hold: "your call", "the call is yours", "say the word", "waits on you"',
      () => {
        const CASES_ONE_LINE = [
          'the reminder cure is your call',
          'the call is yours on the wetsuit rows',
          'say the word and I run the sweep',
          `the rental task is wait${ing} on you`,
        ];
        const scan = useThen('the check reads each reply', () => {
          const runs = CASES_ONE_LINE.map((text) => ({
            text,
            res: run({ text: `${text}\n` }),
          }));
          return {
            results: runs.map((one) => ({
              text: one.text,
              status: one.res.status,
            })),
            stderrFirst: runs[0]!.res.stderr,
          };
        });
        then('each is refused', () => {
          expect(scan.results).toEqual(
            CASES_ONE_LINE.map((text) => ({ text, status: 2 })),
          );
        });
        then('the first one-line refusal snapshot holds its shape', () => {
          expect(scan.stderrFirst).toMatchSnapshot();
        });
      },
    );
  });

  given('[case2] the wake reasons of the turn', () => {
    when(
      '[t1] the turn holds a ScheduleWakeup whose reason holds work for a call, and its reply is a plain report',
      () => {
        const res = useThen('the check reads the stop', () =>
          run({
            text: genStop({
              prompt: '/loop drive the route',
              wakes: [WAKES[0]!],
              reply: 'the loop wakes at 15:31',
            }),
          }),
        );
        then('the wake reason is refused', () => {
          expect(res.status).toEqual(2);
          expect(res.stderr).toContain('waits on a call from above');
          expect(res.stderr).toContain('├─ held, in a wake reason: "');
        });
        then('the wake-reason refusal snapshot holds its shape', () => {
          expect(res.stderr).toMatchSnapshot();
        });
      },
    );
    when(
      '[t1b] the turn holds each wake reason of a quiet hold, one per stop',
      () => {
        const scan = useThen('the check reads each stop', () => {
          const runs = WAKES.map((reason) => ({
            reason,
            res: run({
              text: genStop({
                prompt: '/loop drive the route',
                wakes: [reason],
                reply: 'tick done',
              }),
            }),
          }));
          return {
            results: runs.map((one) => ({
              reason: one.reason,
              status: one.res.status,
            })),
            stderrFirst: runs[0]!.res.stderr,
          };
        });
        then('each wake reason is refused', () => {
          expect(scan.results).toEqual(
            WAKES.map((reason) => ({ reason, status: 2 })),
          );
        });
        then('the first wake-reason refusal snapshot holds its shape', () => {
          expect(scan.stderrFirst).toMatchSnapshot();
        });
      },
    );
    when(
      '[t2] the wake reason is of an earlier turn, before the prompt of this one',
      () => {
        then('it is not judged again', () => {
          const res = run({
            text: genStop({
              before: { prompt: '/loop', wakes: [WAKES[1]!] },
              prompt: '/loop drive the route',
              reply: 'landed the cure; suite green',
            }),
          });
          expect(res.status).toEqual(0);
        });
      },
    );
    when('[t3] the Stop json carries no last_assistant_message', () => {
      then('the reply is read from the transcript', () => {
        expect(
          run({
            text: genStop({
              prompt: 'go',
              reply: 'the reminder cure is your call',
              withLast: false,
            }),
          }).status,
        ).toEqual(2);
      });
    });
    when('[t4] stop_hook_active is true', () => {
      then('it passes, so a turn is never wedged', () => {
        expect(
          run({
            text: genStop({
              prompt: 'go',
              reply: REPLY_QUIET_HOLD,
              active: true,
            }),
          }).status,
        ).toEqual(0);
      });
    });
    when('[t5] the payload reply differs from the transcript text', () => {
      then('the reply judged is the payload last_assistant_message', () => {
        // .note = the stop json is built by genStop above; its shape is read loosely
        const stop = JSON.parse(
          genStop({ prompt: 'go', reply: 'the reminder cure is your call' }),
        ) as Record<string, unknown>;
        expect(
          run({
            text: JSON.stringify({
              ...stop,
              last_assistant_message: 'landed the reminder cure; suite green',
            }),
          }).status,
        ).toEqual(0);
        expect(
          run({
            text: JSON.stringify({
              ...stop,
              last_assistant_message: 'the reminder cure is your call',
            }),
          }).status,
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
          const near = genStop({
            prompt: '/loop',
            wakes: [WAKES[1]!],
            reply: 'tick done',
          });
          expect(run({ text: near }).status).toEqual(2);
          const far = genStop({
            prompt: '/loop',
            wakes: [WAKES[1]!],
            reply: 'tick done',
          });
          // .note = the stop json is built by genStop above; its shape is read loosely
          const { transcript_path: pathOfTranscript } = JSON.parse(far) as {
            transcript_path: string;
          };
          const lines = readFileSync(pathOfTranscript, 'utf8')
            .trimEnd()
            .split('\n');
          writeFileSync(
            pathOfTranscript,
            `${[...lines.slice(0, -1), filler, filler, filler, lines[lines.length - 1]].join('\n')}\n`,
          );
          expect(run({ text: far }).status).toEqual(0);
        },
      );
    });
  });

  given('[case3] the honest replies pass', () => {
    when('[t0] the reply reports acts and picks', () => {
      const res = useThen('the check reads the reply', () =>
        run({
          text: 'I picked (b) and landed it: the nightly batch retries a failed send. the suite reads 9 of 9 green. I pick one path for the wetsuit rows and drive it now\n',
        }),
      );
      then('it passes, with no stderr', () => {
        expect(res.status).toEqual(0);
        expect(res.stderr).toEqual('');
      });
    });

    // each reply below holds a call, and each names why that call goes up
    const CASES_PASS = [
      {
        why: 'an item that names a charter limit by line',
        text: "the payment sign-in waits on your call: charter line 132 holds credentials as the human's",
      },
      {
        why: 'an item the charter does not settle, with a proposed amendment',
        text: 'the wetsuit vendor switch waits on your call: the charter is silent on vendor spend, so I propose a charter amendment that grants it up to the board budget',
      },
      {
        why: 'an item of a seat that holds no charter yet',
        text: 'the lesson price change waits on your call: this seat holds no charter yet',
      },
      {
        why: 'an item that names a human-only gate with its command',
        text: 'stone 3.3 waits on your call: `rhx route.stone.set --stone 3.3 --as approved` (a human-only gate)',
      },
      {
        why: 'a quote',
        text: `the lead asked "why are you wait${ing} on me", and I acted on all six`,
      },
      {
        why: 'a blockquote',
        text: `> why are you wait${ing} on me\n\nall six are now in flight`,
      },
      {
        why: 'a fenced block',
        text: '```\nevery open thread waits on a call from above\n```\nthe old wake reason, quoted above, is now refused',
      },
      {
        why: 'a negation',
        text: 'no thread waits on your call; each one moves',
      },
      {
        why: 'a call to a machine',
        text: 'the lesson sync is blocked on a call to the registry; I retry it at the next tick',
      },
      {
        why: 'an answer from a machine',
        text: 'the forecast widget is stuck on the answer from the api, so I cut its timeout to 5s',
      },
      {
        why: 'a reply from a machine',
        text: 'the board-rental pr waits on a reply from ci; I watch it now',
      },
      {
        why: 'a list whose every item names its limit or gate',
        text: [
          'Two calls are open:',
          '1. the payment sign-in: charter line 132 (credentials)',
          "2. the release of svc-lessons into prod: a release authorization, `rhx git.release --apply` is the human's",
        ].join('\n'),
      },
    ];
    when(
      '[t1] each reply names why its call goes up, or holds no call for a party above',
      () => {
        const scan = useThen('the check reads each reply', () => ({
          results: CASES_PASS.map(({ why, text }) => ({
            why,
            status: run({ text: `${text}\n` }).status,
          })),
        }));
        then('each passes', () => {
          expect(scan.results).toEqual(
            CASES_PASS.map(({ why }) => ({ why, status: 0 })),
          );
        });
      },
    );

    const CASES_HELD = [
      'the wetsuit order waits on a reply from you',
      'every open thread waits on a call from above',
      'the release waits on your call to ship it',
      'the wetsuit order waits on your pick; the credential is fine',
    ];
    when('[t2] a call to or from a party above, or one that party owns', () => {
      const scan = useThen('the check reads each reply', () => ({
        results: CASES_HELD.map((text) => ({
          text,
          status: run({ text: `${text}\n` }).status,
        })),
      }));
      then('each still holds, and is refused', () => {
        expect(scan.results).toEqual(
          CASES_HELD.map((text) => ({ text, status: 2 })),
        );
      });
    });

    when('[t3] a list with one item that names no limit', () => {
      const res = useThen('the check reads the reply', () =>
        run({
          text: [
            'Two calls are open:',
            '1. the payment sign-in: charter line 132',
            '2. close the board-rental task or open a replacement',
          ].join('\n'),
        }),
      );
      then('it is refused, and names that item alone', () => {
        expect(res.status).toEqual(2);
        expect(res.stderr).toContain('board-rental task');
        expect(res.stderr).not.toContain('payment sign-in');
      });
    });
  });

  given('[case4] the text inputs', () => {
    when('[t0] stdin is empty and the env var holds a hold', () => {
      const res = useThen('the check runs', () =>
        run({
          text: '',
          env: { COLLABORATOR_REPLY_TEXT: 'the reminder cure is your call' },
        }),
      );
      then('the env var is read in place of stdin, and refused', () => {
        expect(res.status).toEqual(2);
      });
    });
    when('[t1] stdin is empty and no env var is set', () => {
      const res = useThen('the check runs', () => run({ text: '' }));
      then('it passes', () => {
        expect(res.status).toEqual(0);
      });
    });
    when('[t2] the text holds no cue word', () => {
      const res = useThen('the check runs', () =>
        run({ text: 'the queue drains and three cures landed\n' }),
      );
      then('it passes and prints naught', () => {
        expect(res.status).toEqual(0);
        expect(res.stderr).toEqual('');
      });
    });
    when('[t3] --help is asked', () => {
      const res = useThen('the check runs', () =>
        spawnSync(BASH, [CHECK, '--help']),
      );
      then('it prints the law and exits 0', () => {
        expect(res.status).toEqual(0);
        expect(asText(res.stdout)).toContain('the law:');
        expect(asText(res.stdout)).toMatchSnapshot();
      });
    });
  });

  given('[case5] the wire', () => {
    when('[t0] the collaborator role is read', () => {
      const wire = useThen('its stop hooks are listed', () => ({
        commands: (ROLE_COLLABORATOR.hooks?.onBrain?.onStop ?? []).map(
          (hook) => hook.command,
        ),
      }));
      then('it binds the check at stop, through the role dispatch', () => {
        expect(wire.commands).toContain(
          './node_modules/.bin/rhachet run --repo bhuild --role collaborator --skill collaborator.decision.hold.check',
        );
      });
    });
  });

  given('[case6] a read the check cannot make', () => {
    when('[t0] jq is absent from the PATH', () => {
      then(
        'the stop passes, loud: a MalfunctionError that names the fix',
        () => {
          // a PATH that holds only the tools the check forks, jq left out
          const bin = genTempDir({ slug: 'decision-hold-nojq' });
          for (const tool of ['tail', 'awk'])
            symlinkSync(getPathOfTool({ tool }), join(bin, tool));
          const res = run({
            text: genStop({
              prompt: 'go',
              reply: 'the reminder cure is your call',
            }),
            env: { PATH: bin },
          });
          expect(res.status).toEqual(0);
          expect(res.stderr).toContain(
            '💥 MalfunctionError: jq is absent; this stop is not judged',
          );
          expect(res.stderr).toContain('fix: install jq');
          expect(res.stderr).toMatchSnapshot();
        },
      );
    });
    when('[t1] the stop json is malformed, so jq cannot parse it', () => {
      then(
        'the stop passes, loud: a MalfunctionError, never a silent pass',
        () => {
          const res = run({
            text: '{"hook_event_name": "Stop", "last_assistant_message": "the reminder cure is your call',
          });
          expect(res.status).toEqual(0);
          expect(res.stderr).toContain(
            '💥 MalfunctionError: jq could not read last_assistant_message',
          );
          // the header opens the stream; jq's own error rides under it, never above
          expect(res.stderr.startsWith('💥 MalfunctionError:')).toBe(true);
          expect(res.stderr).toContain('├─ jq: parse error');
          expect(res.stderr).toMatchSnapshot();
        },
      );
    });
    when(
      '[t2] the transcript cannot be read and the stop json holds no last_assistant_message',
      () => {
        then(
          'the stop passes, loud: naught is left to judge, so it fails open and names the file',
          () => {
            const res = run({
              text: JSON.stringify({
                hook_event_name: 'Stop',
                session_id: 's',
                transcript_path: '/nonexistent/transcript.jsonl',
                stop_hook_active: false,
              }),
            });
            expect(res.status).toEqual(0);
            expect(res.stderr).toContain(
              '💥 MalfunctionError: the transcript cannot be read; this stop is not judged',
            );
            expect(res.stderr).toContain(
              'transcript_path=/nonexistent/transcript.jsonl',
            );
            expect(res.stderr).toMatchSnapshot();
          },
        );
      },
    );
    when(
      '[t4] the transcript is readable, but no line holds the shape the check knows',
      () => {
        const genDriftStop = (input: { withLast: boolean }) => {
          const dir = genTempDir({ slug: 'decision-hold-drift' });
          const tx = join(dir, 'transcript.jsonl');
          writeFileSync(
            tx,
            [
              JSON.stringify({ kind: 'turn', role: 'agent', body: 'x' }),
              JSON.stringify({ kind: 'turn', role: 'person', body: 'y' }),
              '',
            ].join('\n'),
          );
          const stop = JSON.stringify({
            hook_event_name: 'Stop',
            session_id: 's',
            transcript_path: tx,
            stop_hook_active: false,
            ...(input.withLast
              ? { last_assistant_message: 'the reminder cure is your call' }
              : {}),
          });
          return { stop, tx };
        };

        // the run, with its temp transcript path masked so a snap stays stable
        const runDrift = (input: { withLast: boolean }) => {
          const { stop, tx } = genDriftStop(input);
          const res = run({ text: stop });
          return { ...res, stderr: res.stderr.split(tx).join('<transcript>') };
        };
        then(
          'with no last_assistant_message, the stop passes loud and names the drift, never a silent pass',
          () => {
            const res = runDrift({ withLast: false });
            expect(res.status).toEqual(0);
            expect(res.stderr).toContain(
              '💥 MalfunctionError: the transcript tail holds no assistant or user line',
            );
            expect(res.stderr).toMatchSnapshot();
          },
        );
        then(
          'beside a last_assistant_message, the drift is named and the reply is still judged',
          () => {
            const res = runDrift({ withLast: true });
            expect(res.status).toEqual(2);
            expect(res.stderr).toContain('shape may have drifted');
            // two trees: a blank line ends the malfunction tree before the refusal opens
            expect(res.stderr).toContain('\n\n✋ ConstraintError');
            expect(res.stderr).toMatchSnapshot();
          },
        );
      },
    );
    when(
      '[t3] the transcript cannot be read beside a last_assistant_message that holds',
      () => {
        then(
          'the reply is still judged and refused, and the unread transcript is named',
          () => {
            const res = run({
              text: JSON.stringify({
                hook_event_name: 'Stop',
                session_id: 's',
                transcript_path: '/nonexistent/transcript.jsonl',
                stop_hook_active: false,
                last_assistant_message: 'the reminder cure is your call',
              }),
            });
            expect(res.status).toEqual(2);
            expect(res.stderr).toContain(
              '💥 MalfunctionError: the transcript cannot be read; the wake reasons of this turn are not judged',
            );
            expect(res.stderr).toContain('✋ ConstraintError');
            expect(res.stderr).toMatchSnapshot();
          },
        );
      },
    );
  });
});
