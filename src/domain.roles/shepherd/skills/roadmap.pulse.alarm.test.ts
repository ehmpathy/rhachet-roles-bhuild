import * as path from 'path';
import { given, then, when } from 'test-fns';

// the module is plain js, since the shell skill runs it with node and no build
// eslint-disable-next-line @typescript-eslint/no-require-imports
const alarm = require(path.join(__dirname, 'roadmap.pulse.alarm.js'));

interface Alarm {
  key: string;
  slug: string;
  kind: string;
  why: string;
  act: string;
}
type TaskSeed = Record<string, unknown>;

// a surf school's tasks, from a roadmap whose day 0 is dec 1
const asContent = (tasks: TaskSeed[]) => ({
  meta: { day0: '2026-12-01' },
  tasks,
});
const getAlarms = (input: {
  tasks: TaskSeed[];
  nowDay: number;
  bufferLeft?: Record<string, number | null>;
  flags?: Record<string, unknown>[];
  retiredMap?: Record<string, string>;
}): Alarm[] => {
  const { tasks, ...rest } = input;
  return alarm.getPulseAlarms({ content: asContent(tasks), ...rest });
};
const asKinds = (alarms: Alarm[]): string[] =>
  alarms.reduce((acc, a) => [...acc, a.kind], [] as string[]);
const getOneOfKind = (alarms: Alarm[], kind: string): Alarm | null =>
  alarms.find((a) => a.kind === kind) ?? null;

describe('roadmap.pulse.alarm.js', () => {
  given('[case1] a stone of a subbehavior at a judge', () => {
    const getAlarmsAtStone = (input: { stone: string; judge: string }) =>
      getAlarms({
        tasks: [
          {
            slug: 'M2.1.1F',
            progress: {
              route: {
                stone: input.stone,
                status: 'arrived',
                line: `🗿 ${input.stone}, judge, ${input.judge} 👋`,
                source: 'origin',
                pushedAt: '2026-12-05',
              },
              pull: { status: 'no pull yet' },
            },
          },
        ],
        nowDay: 4.3,
      });

    when('[t0] the judge is approved?', () => {
      for (const stone of [
        '1.vision',
        '3.3.1.blueprint.product',
        '5.5.playtest',
      ])
        then(`${stone} raises approval-owed, the shepherd's move`, () => {
          const found = getOneOfKind(
            getAlarmsAtStone({ stone, judge: 'approved?' }),
            'approval-owed',
          );
          expect(found?.why).toContain(stone);
          expect(found?.act).toContain('approve it');
        });
    });

    when('[t1] the judge is reviewed?', () => {
      then('no approval is owed', () => {
        const kinds = asKinds(
          getAlarmsAtStone({ stone: '1.vision', judge: 'reviewed?' }),
        );
        expect(kinds).not.toContain('approval-owed');
      });
    });
  });

  given('[case2] a tree with no recent push', () => {
    const getIdle = (input: {
      nowDay: number;
      bufferLeft: Record<string, number | null>;
    }) =>
      getOneOfKind(
        getAlarms({
          tasks: [
            {
              slug: 'A',
              progress: {
                route: {
                  stone: '5.1.x',
                  status: 'arrived',
                  source: 'origin',
                  pushedAt: '2026-12-04',
                },
                pull: {},
              },
            },
          ],
          ...input,
        }),
        'route-idle',
      );

    when('[t0] it was pushed today', () => {
      then('it is not idle', () => {
        expect(getIdle({ nowDay: 3.3, bufferLeft: {} })).toEqual(null);
      });
    });

    when('[t1] no buffer is left', () => {
      then('it is idle by noon of the next day, not before', () => {
        expect(getIdle({ nowDay: 4.3, bufferLeft: { A: 0 } })).toEqual(null);
        expect(getIdle({ nowDay: 4.6, bufferLeft: { A: 0 } })).not.toEqual(
          null,
        );
        expect(getIdle({ nowDay: 4.6, bufferLeft: { A: -2 } })).not.toEqual(
          null,
        );
      });
    });

    when('[t2] buffer is left, or none is known', () => {
      then('it is idle at the full limit alone, with the buffer named', () => {
        expect(getIdle({ nowDay: 4.6, bufferLeft: { A: 4 } })).toEqual(null);
        expect(getIdle({ nowDay: 4.6, bufferLeft: { A: null } })).toEqual(null);
        expect(getIdle({ nowDay: 4.6, bufferLeft: {} })).toEqual(null);
        expect(getIdle({ nowDay: 5.1, bufferLeft: { A: 4 } })?.why).toContain(
          '4d of buffer left',
        );
      });
    });

    when('[t3] its route is complete', () => {
      then('it is never idle', () => {
        const kinds = asKinds(
          getAlarms({
            tasks: [
              {
                slug: 'B',
                progress: {
                  route: {
                    status: 'route complete',
                    source: 'origin',
                    pushedAt: '2026-11-26',
                  },
                  pull: { status: 'approved' },
                },
              },
            ],
            nowDay: 4.3,
          }),
        );
        expect(kinds).not.toContain('route-idle');
      });
    });
  });

  given('[case3] a seat line that shows a block', () => {
    when('[t0] its pull is not merged', () => {
      then('it raises route-blocked, with the line', () => {
        const found = getOneOfKind(
          getAlarms({
            tasks: [
              {
                slug: 'M1.1.1B',
                progress: {
                  route: {
                    stone: '5.1.execution.from_vision',
                    status: 'approved, not yet passed',
                    line: '🗿 5.1.execution.from_vision, yield, blocked ✋',
                    source: 'origin',
                    pushedAt: '2026-12-05',
                  },
                  pull: { number: 17, status: 'approved' },
                },
              },
            ],
            nowDay: 4.3,
          }),
          'route-blocked',
        );
        expect(found?.why).toContain('✋');
      });
    });

    when('[t1] its pull is merged', () => {
      then('it raises merge-unread alone', () => {
        const out = getAlarms({
          tasks: [
            {
              slug: 'M1.0.1B',
              progress: {
                route: {
                  status: 'blocked',
                  line: '🗿 5.3.verification, yield, blocked ✋',
                  source: 'local',
                },
                pull: { number: 9, status: 'merged' },
              },
            },
          ],
          nowDay: 4.3,
        });
        expect(asKinds(out)).toEqual(['merge-unread']);
      });
    });
  });

  given('[case4] a merged pull', () => {
    when('[t0] its task is not yet released', () => {
      then('it owes a read of its last head', () => {
        const out = getAlarms({
          tasks: [
            {
              slug: 'A',
              progress: {
                route: {},
                pull: { number: 31, status: 'merged', head: '5a51f6c' },
              },
            },
          ],
          nowDay: 4.3,
        });
        expect(asKinds(out)).toEqual(['merge-unread']);
        expect(out[0]?.why).toContain('5a51f6c');
      });
    });

    when('[t1] its task is released', () => {
      then('it owes naught', () => {
        const out = getAlarms({
          tasks: [
            {
              slug: 'B',
              progress: {
                released: '2026-12-04',
                route: {},
                pull: { number: 32, status: 'merged' },
              },
            },
          ],
          nowDay: 4.3,
        });
        expect(out).toEqual([]);
      });
    });
  });

  given('[case5] a stalled task', () => {
    const TASK_STALLED = {
      slug: 'A',
      waits: [],
      progress: { route: { status: 'blocked: needs a grant' }, pull: {} },
    };
    const DEPENDENTS = [
      { slug: 'B', waits: [['A', 'build']], progress: { route: {}, pull: {} } },
      { slug: 'C', waits: [['A', 'prove']], progress: { route: {}, pull: {} } },
    ];
    const getStall = (input: {
      nowDay: number;
      bufferLeft?: Record<string, number | null>;
    }) =>
      getOneOfKind(
        getAlarms({ tasks: [TASK_STALLED, ...DEPENDENTS], ...input }),
        'upstream-stalled',
      );

    when('[t0] other tasks wait on it', () => {
      then('it names every task it blocks', () => {
        expect(getStall({ nowDay: 4.3 })?.why).toContain('B, C');
      });

      then('it alarms again each day it stands', () => {
        expect(getStall({ nowDay: 4.3 })?.key).not.toEqual(
          getStall({ nowDay: 5.3 })?.key,
        );
      });

      then('it names the buffer left, and alarms daily with buffer too', () => {
        const dayOne = getStall({ nowDay: 4.3, bufferLeft: { A: 4 } });
        const dayTwo = getStall({ nowDay: 5.3, bufferLeft: { A: 4 } });
        expect(dayOne?.why).toContain('4d of buffer left');
        expect(dayOne?.key).not.toEqual(dayTwo?.key);
        expect(getStall({ nowDay: 5.3, bufferLeft: { A: 0 } })?.why).toContain(
          'no buffer left',
        );
      });
    });

    when('[t1] no task waits on it', () => {
      then('it raises route-blocked, never upstream-stalled', () => {
        const kinds = asKinds(
          getAlarms({ tasks: [TASK_STALLED], nowDay: 4.3 }),
        );
        expect(kinds).toEqual(['route-blocked']);
      });
    });
  });

  given('[case6] stalls, a slip, and a review owed, over two days', () => {
    const DAILY = ['route-blocked', 'route-idle', 'checks-red', 'start-late'];
    const getKey = (input: { nowDay: number; kind: string }) =>
      getOneOfKind(
        getAlarms({
          tasks: [
            {
              slug: 'A',
              waits: [],
              progress: {
                route: { status: 'blocked: needs a grant' },
                pull: {},
              },
            },
            {
              slug: 'B',
              waits: [],
              progress: {
                route: {
                  status: 'arrived',
                  source: 'origin',
                  pushedAt: '2026-12-01',
                },
                pull: {},
              },
            },
            {
              slug: 'C',
              waits: [],
              progress: {
                route: {},
                pull: { number: 8, status: 'checks red (1 of 16)' },
              },
            },
            {
              slug: 'D',
              waits: [],
              progress: {
                route: {},
                pull: { number: 9, status: 'ready for review' },
              },
            },
          ],
          nowDay: input.nowDay,
          bufferLeft: { A: 6, B: 6, C: null, D: 6 },
          flags: [{ slug: 'D', kind: 'start-late', bufferLeft: 6 }],
        }),
        input.kind,
      )?.key ?? null;

    when('[t0] the pulse runs twice in one day', () => {
      for (const kind of DAILY)
        then(`${kind} alarms once`, () => {
          const key = getKey({ nowDay: 4.3, kind });
          expect(key).not.toEqual(null);
          expect(getKey({ nowDay: 4.6, kind })).toEqual(key);
        });
    });

    when('[t1] the pulse runs the next day', () => {
      for (const kind of DAILY)
        then(`${kind} alarms again`, () => {
          expect(getKey({ nowDay: 5.3, kind })).not.toEqual(
            getKey({ nowDay: 4.3, kind }),
          );
        });

      then('review-owed does not alarm again', () => {
        const key = getKey({ nowDay: 4.3, kind: 'review-owed' });
        expect(key).not.toEqual(null);
        expect(getKey({ nowDay: 5.3, kind: 'review-owed' })).toEqual(key);
      });
    });
  });

  given('[case7] alarms with different buffers left', () => {
    when('[t0] they are ranked', () => {
      then(
        'the least buffer left comes first, then off path or unknown',
        () => {
          const out: { slug: string }[] = alarm.asAlarmsRanked({
            alarms: [
              { slug: 'off' },
              { slug: 'wide' },
              { slug: 'late' },
              { slug: 'spent' },
              { slug: 'unknown' },
            ],
            bufferLeft: { off: null, wide: 6, late: -2, spent: 0 },
          });
          expect(out).toEqual([
            { slug: 'late' },
            { slug: 'spent' },
            { slug: 'wide' },
            { slug: 'off' },
            { slug: 'unknown' },
          ]);
        },
      );
    });
  });

  given('[case8] a dependent ready for review', () => {
    const getAlarmsWithUpstream = (status: string) =>
      getAlarms({
        tasks: [
          {
            slug: 'A',
            waits: [],
            progress: { route: {}, pull: { number: 5, status } },
          },
          {
            slug: 'B',
            waits: [['A', 'build']],
            progress: {
              route: {},
              pull: { number: 6, status: 'ready for review' },
            },
          },
        ],
        nowDay: 4.3,
      });

    when('[t0] the task it builds on has not merged', () => {
      then('it raises merge-premature, and names the task', () => {
        const found = getOneOfKind(
          getAlarmsWithUpstream('ready for review'),
          'merge-premature',
        );
        expect(found?.slug).toEqual('B');
        expect(found?.why).toContain('it builds on A');
      });
    });

    when('[t1] the task it builds on has merged', () => {
      then('it is not premature', () => {
        expect(asKinds(getAlarmsWithUpstream('merged'))).not.toContain(
          'merge-premature',
        );
      });
    });
  });

  given('[case9] review items from a reviewer, a bot, and the crew', () => {
    const feedback: { exid: string }[] = alarm.asReviewFeedback({
      items: [
        {
          exid: 'c1',
          user: 'reviewer-a',
          at: '2026-12-03',
          body: 'rename the field',
        },
        { exid: 'c2', user: 'ci[bot]', at: '2026-12-04', body: 'coverage 91%' },
        { exid: 'c3', user: 'crew-mech', at: '2026-12-05', body: 'done' },
        {
          exid: 'r4',
          user: 'reviewer-a',
          at: '2026-12-06',
          body: '',
          verdict: 'COMMENTED',
        },
        {
          exid: 'r5',
          user: 'reviewer-a',
          at: '2026-12-07',
          body: '',
          verdict: 'CHANGES_REQUESTED',
        },
      ],
      crewLogins: ['crew-mech'],
    });

    when('[t0] they are read as feedback', () => {
      then('the bot, the crew, and an empty comment are skipped', () => {
        expect(feedback).toMatchObject([{ exid: 'c1' }, { exid: 'r5' }]);
      });
    });

    when('[t1] they are raised', () => {
      then('feedback-unread is keyed on the newest item', () => {
        const alarms: Alarm[] = alarm.getReviewFeedbackAlarms({
          content: asContent([
            {
              slug: 'A',
              progress: { pull: { number: 7, status: 'ready for review' } },
            },
          ]),
          feedbackByTask: { A: feedback },
        });
        expect(alarms).toMatchObject([
          { key: 'A:feedback-unread:r5', kind: 'feedback-unread' },
        ]);
      });
    });
  });

  given('[case10] a pull whose next move is named by its status', () => {
    const getKindsOfStatus = (status: string) =>
      asKinds(
        getAlarms({
          tasks: [
            {
              slug: 'A',
              progress: { route: {}, pull: { number: 25, status } },
            },
          ],
          nowDay: 4.3,
        }),
      );

    when('[t0] it is ready for review', () => {
      then('it owes a first pass', () => {
        expect(getKindsOfStatus('ready for review')).toEqual(['review-owed']);
      });
    });

    when('[t1] its checks are red', () => {
      then('it owes a chase', () => {
        expect(getKindsOfStatus('checks red (1 of 16)')).toEqual([
          'checks-red',
        ]);
      });
    });
  });

  given('[case11] a roadmap with a retired slugs table', () => {
    const roadmapText = [
      '# x',
      '',
      '## retired slugs',
      '',
      '| retired slug | named | now | by |',
      '|---|---|---|---|',
      '| M1.0.2B | board rentals | M1.0.4B | x |',
      '| T21 | lesson reminders | M2.1.1F | x |',
      '',
      '## dependency order',
      '| M1.0.3B | none | | — |',
      '',
    ].join('\n');

    when('[t0] the table is read', () => {
      then('it yields the retired slugs, and only them', () => {
        expect(alarm.asRetiredSlugs({ roadmapText })).toEqual([
          'M1.0.2B',
          'T21',
        ]);
      });

      then('it yields the slug that now names each one', () => {
        expect(alarm.asRetiredSlugMap({ roadmapText })).toEqual({
          'M1.0.2B': 'M1.0.4B',
          T21: 'M2.1.1F',
        });
      });
    });

    when('[t1] a route still cites a listed slug and an unlisted one', () => {
      then('it names the new slug, and asks the table for the other', () => {
        const found = getOneOfKind(
          getAlarms({
            tasks: [
              {
                slug: 'M2.2.1F',
                progress: { route: { retiredCites: ['T21', 'T99'] }, pull: {} },
              },
            ],
            nowDay: 4.3,
            retiredMap: alarm.asRetiredSlugMap({ roadmapText }),
          }),
          'slugs-retired',
        );
        expect(found?.why).toContain('T21 → M2.1.1F');
        expect(found?.why).toContain('T99 → unmapped');
        expect(found?.act).toContain('first add T99');
      });
    });

    when('[t2] the table wears its old title', () => {
      const roadmapTextOld = roadmapText.replace(
        '## retired slugs',
        '## retired ids',
      );

      then('each read refuses it, and names the new title', () => {
        for (const read of [alarm.asRetiredSlugs, alarm.asRetiredSlugMap])
          expect(() => read({ roadmapText: roadmapTextOld })).toThrow(
            'which is now `## retired slugs`',
          );
      });
    });
  });

  given('[case13] a fleet that raises every kind of alarm at once', () => {
    const KINDS = [
      ...['approval-owed', 'review-owed', 'feedback-unread', 'merge-unread'],
      ...['route-blocked', 'route-idle', 'checks-red', 'slugs-retired'],
      ...['upstream-stalled', 'merge-premature'],
      ...['start-late', 'shippable-late', 'release-late'],
    ];
    const asTask = (
      slug: string,
      progress: object,
      waits: string[][] = [],
    ) => ({
      slug,
      waits,
      progress: { route: {}, pull: {}, ...progress },
    });
    const TASKS = [
      asTask('M1.1.1B', {
        route: {
          stone: '1.vision',
          line: '🗿 1.vision, judge, approved? 👋',
          pushedAt: '2026-12-05',
        },
      }),
      asTask('M1.1.2B', {
        route: { status: 'blocked: needs a grant' },
      }),
      asTask(
        'M1.1.3F',
        { pull: { number: 42, status: 'ready for review', head: 'c0a57a1' } },
        [['M1.1.2B', 'build']],
      ),
      asTask('M1.1.4B', {
        pull: { number: 31, status: 'merged', head: '5a51f6c' },
      }),
      asTask('M1.2.1B', {
        route: {
          status: 'arrived',
          source: 'origin',
          pushedAt: '2026-12-01',
        },
      }),
      asTask('M1.2.2B', {
        pull: { number: 8, status: 'checks red (1 of 16)' },
      }),
      asTask('M1.2.3F', { route: { retiredCites: ['T21', 'T99'] } }),
    ];

    when('[t0] each alarm is raised', () => {
      const bufferLeft = { 'M1.1.2B': 0, 'M1.2.1B': 4, 'M1.2.2B': null };
      const alarms: Alarm[] = [
        ...getAlarms({
          tasks: TASKS,
          nowDay: 4.3,
          bufferLeft,
          retiredMap: { T21: 'M2.1.1F' },
          flags: [
            { slug: 'M1.2.1B', kind: 'release-late', bufferLeft: 4 },
            { slug: 'M1.2.2B', kind: 'shippable-late', bufferLeft: null },
            { slug: 'M1.2.3F', kind: 'start-late', bufferLeft: 0 },
          ],
        }),
        ...alarm.getReviewFeedbackAlarms({
          content: asContent(TASKS),
          feedbackByTask: {
            'M1.1.3F': [
              { exid: 'c1', user: 'surf-reviewer', at: '2026-12-04' },
            ],
          },
        }),
      ];

      then('every kind the help names is raised', () => {
        expect([...new Set(asKinds(alarms))].sort()).toEqual([...KINDS].sort());
      });

      then('the words of each are snapped, as the pulse prints them', () => {
        const words = alarms.reduce<string[]>(
          (acc, a) => [
            ...acc,
            `${a.slug} ${a.kind}: ${a.why}\n└─ act: ${a.act}`,
          ],
          [],
        );
        expect(words.join('\n\n')).toMatchSnapshot();
      });
    });
  });

  given('[case12] the alarm keys of the last pulse', () => {
    when('[t0] an alarm it saw and one it did not are raised', () => {
      then('only the unseen one is new', () => {
        expect(
          alarm.asNewAlarms({
            alarms: [{ key: 'a' }, { key: 'b' }],
            priorKeys: ['a'],
          }),
        ).toEqual([{ key: 'b' }]);
      });
    });
  });
});
