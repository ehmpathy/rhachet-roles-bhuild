import * as path from 'path';
import { getError, given, then, when } from 'test-fns';

// the module is plain js, since the shell skill runs it with node and no build
// eslint-disable-next-line @typescript-eslint/no-require-imports
const progress = require(path.join(__dirname, 'roadmap.progress.get.js'));

type ProgressSeed = Record<string, unknown>;
interface TaskSeed {
  slug: string;
  title: string;
  size: [number, number];
  waits: [string, 'build' | 'prove'][];
  progress?: ProgressSeed;
  [key: string]: unknown;
}
interface Flag {
  slug: string;
  kind: string;
  by: number;
  due: number;
  buffer: number | null;
  review: { pull: number; shippable: boolean; stone: string | null } | null;
}
interface Progress {
  laid: Record<string, { start: number; end: number }>;
  buffer: Record<string, number | null>;
  bufferLeft: Record<string, number | null>;
  liveSlip: number;
  flags: Flag[];
  stale: boolean;
  staleDays: number | null;
}

/**
 * .what = a surf school's roadmap, worked by hand
 * .note = its schedule, from day 0 (dec 1):
 *   A  [2,1] no waits         code 0-2, release 2-3   buffer 0
 *   B  [1,1] build A          code 3-4, release 4-5   buffer 0
 *   C  [0,1] prove B, cutover release 5-6             buffer 0
 *   D  [1,1] no waits, off the live day's path        code 0-1, release 1-2   buffer null
 */
const asTasks = (bySlug: Record<string, ProgressSeed> = {}): TaskSeed[] => [
  {
    slug: 'A',
    title: 'lesson reminders',
    size: [2, 1],
    waits: [],
    progress: bySlug.A,
  },
  {
    slug: 'B',
    title: 'board rentals',
    size: [1, 1],
    waits: [['A', 'build']],
    progress: bySlug.B,
  },
  {
    slug: 'C',
    title: 'launch the school app',
    size: [0, 1],
    waits: [['B', 'prove']],
    progress: bySlug.C,
  },
  {
    slug: 'D',
    title: 'swell forecasts',
    size: [1, 1],
    waits: [],
    progress: bySlug.D,
  },
];
const getProgress = (input: {
  tasks: TaskSeed[];
  nowDay: number;
  asOf?: string;
  cutover?: string | null;
}): Progress =>
  progress.getProgressFlags({
    content: {
      meta: {
        day0: '2026-12-01',
        asOf: input.asOf,
        rollout: { cutover: input.cutover === undefined ? 'C' : input.cutover },
      },
      tasks: input.tasks,
    },
    nowDay: input.nowDay,
  });
const asFlagNames = (out: Progress): string[] =>
  out.flags.reduce((acc, f) => [...acc, `${f.slug} ${f.kind}`], [] as string[]);

const STARTED = { started: '2026-12-01' };
const RELEASED = {
  started: '2026-12-01',
  shippable: '2026-12-01',
  released: '2026-12-02',
};

describe('roadmap.progress.get.js', () => {
  given('[case1] the roadmap worked by hand', () => {
    when('[t0] it is laid', () => {
      then('the schedule and the buffer match the hand-worked ones', () => {
        const out = getProgress({ tasks: asTasks(), nowDay: 0 });
        expect(out.laid.B?.start).toEqual(3);
        expect(out.laid.C?.end).toEqual(6);
        expect(out.buffer).toEqual({ A: 0, B: 0, C: 0, D: null });
      });
    });

    when('[t1] a sliced rollout names no cutover', () => {
      then('the live day ends on the last dispatched task', () => {
        const out = getProgress({ tasks: asTasks(), nowDay: 0, cutover: null });
        expect(out.buffer.C).toEqual(0);
        expect(out.buffer.A).toEqual(0);
      });
    });

    when('[t2] a wait names a task laid after it', () => {
      then('it is refused by name, never a TypeError', () => {
        const [first, ...rest] = asTasks();
        const error = getError(() =>
          getProgress({
            tasks: [{ ...first!, waits: [['D', 'prove']] }, ...rest],
            nowDay: 0,
          }),
        );
        expect(error).toMatchObject({
          name: 'ConstraintError',
          message: 'A waits on D, which is no earlier task',
          fix: 'order the tasks so each follows every task it waits on; a wait points only at a lower number',
        });
      });

      then('one the roadmap lacks is told apart, with its own fix', () => {
        const [first, ...rest] = asTasks();
        const error = getError(() =>
          getProgress({
            tasks: [{ ...first!, waits: [['Z', 'prove']] }, ...rest],
            nowDay: 0,
          }),
        );
        expect(error).toMatchObject({
          name: 'ConstraintError',
          message: 'A waits on Z, a task the roadmap lacks',
          fix: 'correct the slug, or drop the wait',
        });
      });
    });

    when('[t3] a task is added or re-laid in delivery', () => {
      const getWithD = (seed: ProgressSeed) =>
        getProgress({
          tasks: asTasks().reduce(
            (acc, t) => [...acc, t.slug === 'D' ? { ...t, ...seed } : t],
            [] as TaskSeed[],
          ),
          nowDay: 2.5,
        });

      then('an added task is laid from its add day', () => {
        const out = getWithD({
          addedAt: '2026-12-03',
          progress: { started: '2026-12-03' },
        });
        expect(out.laid.D).toMatchObject({ start: 2, end: 4 });
        expect(asFlagNames(out).join()).not.toContain('D ');
      });

      then('a re-laid task starts on the later of its two days', () => {
        const out = getWithD({ addedAt: '2026-12-02', relaidAt: '2026-12-04' });
        expect(out.laid.D?.start).toEqual(3);
      });
    });
  });

  given('[case2] a roadmap on time', () => {
    when('[t0] each due task has begun', () => {
      then('it raises no flag, and is not stale', () => {
        const out = getProgress({
          tasks: asTasks({ A: STARTED, D: STARTED }),
          asOf: '2026-12-01',
          nowDay: 0.5,
        });
        expect(out.flags).toEqual([]);
        expect(out.stale).toEqual(false);
      });
    });

    when('[t1] every task is released, long after its day', () => {
      then('it raises no flag', () => {
        const out = getProgress({
          tasks: asTasks({
            A: RELEASED,
            B: RELEASED,
            C: RELEASED,
            D: RELEASED,
          }),
          nowDay: 14,
        });
        expect(out.flags).toEqual([]);
      });
    });

    when('[t2] one late task is released', () => {
      then('it is no chase', () => {
        const flagsOf = (progressA: ProgressSeed) =>
          asFlagNames(
            getProgress({
              tasks: asTasks({ A: progressA, D: STARTED }),
              nowDay: 3.5,
            }),
          );
        expect(flagsOf(STARTED)).toContain('A release-late');
        expect(flagsOf(RELEASED)).not.toContain('A release-late');
      });
    });
  });

  given('[case3] a post of progress', () => {
    const getAt = (input: { asOf?: string; nowDay: number }) =>
      getProgress({ tasks: asTasks({ A: STARTED, D: STARTED }), ...input });

    when('[t0] it is a day old', () => {
      then('it is stale, by a day', () => {
        const out = getAt({ asOf: '2026-12-01', nowDay: 1.2 });
        expect(out.stale).toEqual(true);
        expect(out.staleDays).toEqual(1);
      });
    });

    when('[t1] none was ever posted', () => {
      then('it is stale', () => {
        expect(getAt({ nowDay: 0.2 }).stale).toEqual(true);
      });
    });
  });

  given('[case4] a task not begun', () => {
    const getWithB = (progressB?: ProgressSeed) =>
      asFlagNames(
        getProgress({
          tasks: asTasks({
            A: RELEASED,
            D: RELEASED,
            ...(progressB ? { B: progressB } : {}),
          }),
          nowDay: 4.25,
        }),
      );

    when('[t0] the last day its code could begin has passed', () => {
      then('it is start-late, due that day', () => {
        const out = getProgress({
          tasks: asTasks({ A: RELEASED, D: RELEASED }),
          nowDay: 4.25,
        });
        expect(asFlagNames(out)).toEqual(['B start-late']);
        expect(out.flags[0]?.due).toEqual(3);
      });

      then('a route at its first stone still reads as not begun', () => {
        expect(
          getWithB({
            route: { stone: '1.vision', status: 'not begun', passed: 0 },
            pull: { number: null, status: 'no pull yet' },
          }),
        ).toContain('B start-late');
      });
    });

    when('[t1] a pull or a moved route shows it has begun', () => {
      then('it is not start-late, with no start date typed', () => {
        expect(
          getWithB({ pull: { number: 12, status: 'ready for review' } }),
        ).not.toContain('B start-late');
        expect(
          getWithB({
            route: {
              stone: '3.3.1.blueprint.product',
              status: 'arrived',
              passed: 1,
            },
          }),
        ).not.toContain('B start-late');
      });
    });

    when('[t2] its release waits days on another task', () => {
      then('it is not yet late, though its code may begin', () => {
        const out = getProgress({
          tasks: asTasks({ A: STARTED, D: STARTED }),
          nowDay: 0.9,
        });
        expect(asFlagNames(out).join()).not.toContain('C ');
      });
    });
  });

  given('[case5] a task whose code ran past its laid days', () => {
    const getWithA = (progressA: ProgressSeed) =>
      getProgress({
        tasks: asTasks({ A: { ...STARTED, ...progressA }, D: RELEASED }),
        nowDay: 2.5,
      });

    when('[t0] it is not yet shippable', () => {
      then('it is shippable-late, due the last of those days', () => {
        const out = getWithA({});
        expect(asFlagNames(out)).toEqual(['A shippable-late']);
        expect(out.flags[0]?.due).toEqual(2);
      });
    });

    when('[t1] it is shippable', () => {
      then('a posted date clears the flag', () => {
        expect(getWithA({ shippable: '2026-12-02' }).flags).toEqual([]);
      });

      then('a complete route clears it', () => {
        expect(
          getWithA({
            route: { status: 'route complete' },
            pull: { number: 4, status: 'ready for review' },
          }).flags,
        ).toEqual([]);
      });

      then('a merged pull clears it', () => {
        expect(
          getWithA({ pull: { number: 4, status: 'merged' } }).flags,
        ).toEqual([]);
      });
    });
  });

  given('[case6] a task past its laid end', () => {
    when('[t0] it is not released', () => {
      then('it is release-late, by the days past its end', () => {
        const out = getProgress({
          tasks: asTasks({
            A: { ...STARTED, shippable: '2026-12-02' },
            D: RELEASED,
          }),
          nowDay: 3.5,
        });
        expect(out.flags[0]).toMatchObject({
          slug: 'A',
          kind: 'release-late',
          by: 0.5,
        });
      });
    });

    when('[t1] it is shippable and waits at its shipgate', () => {
      then('the flag names its pull, so the ask names the review', () => {
        const out = getProgress({
          tasks: asTasks({
            A: {
              ...STARTED,
              route: { status: 'route complete' },
              pull: { number: 9, status: 'ready for review' },
            },
            D: RELEASED,
          }),
          nowDay: 3.5,
        });
        expect(out.flags[0]).toMatchObject({
          slug: 'A',
          kind: 'release-late',
          review: { pull: 9, shippable: true, stone: null },
        });
      });
    });

    when('[t2] its pull is up, yet its route is not done', () => {
      const getReview = (pullStatus: string) =>
        getProgress({
          tasks: asTasks({
            A: {
              ...STARTED,
              route: { stone: '4.1.roadmap', status: 'not begun', passed: 1 },
              pull: { number: 9, status: pullStatus },
            },
            D: RELEASED,
          }),
          nowDay: 3.5,
        }).flags[0]?.review;

      then('a ready pull names the review, and the stone still owed', () => {
        expect(getReview('ready for review')).toEqual({
          pull: 9,
          shippable: false,
          stone: '4.1.roadmap',
        });
      });

      then('a draft pull waits on no reviewer', () => {
        expect(getReview('draft')).toEqual(null);
      });
    });
  });

  given('[case7] several late tasks', () => {
    const CUTOVER: TaskSeed = {
      slug: 'C',
      title: 'launch the school app',
      size: [0, 1],
      waits: [],
    };

    when('[t0] one is off the live day path', () => {
      then('the chase goes no buffer first, then off the path', () => {
        const out = getProgress({
          tasks: asTasks({ A: STARTED, D: STARTED }),
          nowDay: 3.5,
        });
        expect(out.flags[0]?.buffer).toEqual(0);
        expect(out.flags[out.flags.length - 1]?.slug).toEqual('D');
      });
    });

    when('[t1] a wide buffer is all spent, and a thin one is half kept', () => {
      // L code 0-5, release 5-6, buffer 0 · S end 2, buffer 4 · T end 3, buffer 3 · C cutover 6-7
      const out = getProgress({
        tasks: [
          {
            slug: 'L',
            title: 'lesson page',
            size: [5, 1],
            waits: [],
            progress: STARTED,
          },
          { slug: 'S', title: 'swell forecasts', size: [1, 1], waits: [] },
          {
            slug: 'T',
            title: 'tide tables',
            size: [2, 1],
            waits: [],
            progress: { ...STARTED, shippable: '2026-12-03' },
          },
          {
            ...CUTOVER,
            waits: [
              ['L', 'prove'],
              ['S', 'prove'],
              ['T', 'prove'],
            ],
          },
        ],
        nowDay: 4.5,
      });

      then('the chase ranks by what is left, never by what was given', () => {
        expect(asFlagNames(out)).toEqual(['S start-late', 'T release-late']);
        expect(out.buffer).toMatchObject({ S: 4, T: 3 });
        expect(out.bufferLeft).toMatchObject({ S: 0, T: 2, L: 0 });
      });
    });

    when('[t2] code runs late while its release waits on another task', () => {
      then('it spends no buffer', () => {
        const out = getProgress({
          tasks: [
            {
              slug: 'L',
              title: 'lesson page',
              size: [5, 1],
              waits: [],
              progress: STARTED,
            },
            {
              slug: 'X',
              title: 'reminder opt-in',
              size: [1, 1],
              waits: [['L', 'prove']],
              progress: STARTED,
            },
            { ...CUTOVER, waits: [['X', 'prove']] },
          ],
          nowDay: 2.5,
        });
        expect(asFlagNames(out)).toEqual(['X shippable-late']);
        expect(out.buffer.X).toEqual(0);
        expect(out.bufferLeft.X).toEqual(0);
      });
    });

    when('[t3] the live day is read beside them', () => {
      const getSlip = (input: { progressC?: ProgressSeed; nowDay: number }) =>
        getProgress({
          tasks: asTasks({ A: STARTED, D: STARTED, C: input.progressC ?? {} }),
          nowDay: input.nowDay,
        }).liveSlip;

      then('it has slipped by each day past the last buffer', () => {
        // on day 2 A can still end on day 3, as laid; from then on, each day it runs moves the launch
        expect(getSlip({ nowDay: 2.5 })).toEqual(0);
        expect(getSlip({ nowDay: 3.5 })).toEqual(1);
        expect(getSlip({ nowDay: 9.5 })).toEqual(7);
      });

      then('a task off its path moves it by naught', () => {
        const out = getProgress({
          tasks: asTasks({ A: RELEASED, B: RELEASED, D: STARTED }),
          nowDay: 5.5,
        });
        expect(asFlagNames(out)).toEqual(['D release-late']);
        expect(out.liveSlip).toEqual(0);
      });

      then('once the launch is released, it slips no more', () => {
        expect(getSlip({ progressC: RELEASED, nowDay: 9.5 })).toEqual(0);
      });
    });
  });

  given('[case8] a charter that names the coordinator by an old clone', () => {
    const charterAddress = 'phone://grove=g/tree=t/clone=old';
    const getAddress = (input: {
      charterAddress: string | null;
      inbound: { from: string; at: number }[];
    }): string | null => progress.getCoordinatorAddress(input);

    when('[t0] newer clones have texted from its seat', () => {
      then('it takes the one that texted last, from that seat alone', () => {
        expect(
          getAddress({
            charterAddress,
            inbound: [
              { from: 'phone://grove=g/tree=t/clone=mid', at: 5 },
              { from: 'phone://grove=g/tree=t/clone=new', at: 9 },
              { from: 'phone://grove=g/tree=other/clone=x', at: 99 },
            ],
          }),
        ).toEqual('phone://grove=g/tree=t/clone=new');
      });
    });

    when('[t1] no text came from its seat', () => {
      then('it keeps the address of the charter', () => {
        expect(getAddress({ charterAddress, inbound: [] })).toEqual(
          charterAddress,
        );
      });
    });

    when('[t2] no charter names one', () => {
      then('it has no address', () => {
        expect(getAddress({ charterAddress: null, inbound: [] })).toEqual(null);
      });
    });
  });

  given('[case9] a task at each step of its progress', () => {
    const STEPS: { progress?: ProgressSeed; status: string }[] = [
      { progress: undefined, status: 'queued' },
      { progress: STARTED, status: 'started' },
      { progress: { pull: { number: 4, status: 'draft' } }, status: 'started' },
      {
        progress: { ...STARTED, shippable: '2026-12-02' },
        status: 'shippable',
      },
      {
        progress: { pull: { number: 4, status: 'merged' } },
        status: 'shippable',
      },
      { progress: RELEASED, status: 'released' },
    ];

    STEPS.forEach((step, i) =>
      when(`[t${i}] its progress is ${JSON.stringify(step.progress)}`, () => {
        then(`its status is ${step.status}`, () => {
          expect(progress.getTaskStatus({ progress: step.progress })).toEqual(
            step.status,
          );
        });
      }),
    );
  });
});
