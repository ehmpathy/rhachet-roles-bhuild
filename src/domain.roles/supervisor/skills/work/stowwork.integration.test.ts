import { execFileSync } from 'child_process';
import { MalfunctionError } from 'helpful-errors';
import { join } from 'path';
import { given, then, when } from 'test-fns';

const STOWWORK = join(__dirname, 'stowwork.mjs');
const STALE = 3 * 24 * 3600;

type Seat = {
  pid: number;
  tree: string;
  seat: string;
  reach: string;
  target: string;
  bound: number | null;
  idleSec: number;
  busy: boolean;
  shields: { eyes: boolean; fire: boolean; urgent: boolean };
};

const genSeat = (input: Partial<Seat> & { pid: number }): Seat => ({
  tree: `tree-${input.pid}`,
  seat: 'worker',
  reach: 'remote',
  target: 'directive:book-a-lesson',
  bound: 2,
  idleSec: 60,
  busy: false,
  shields: { eyes: false, fire: false, urgent: false },
  ...input,
});

type Plan = {
  blocked: unknown[];
  targets: {
    target: string;
    keep: { pid: number; shield?: string }[];
    stow: { pid: number; reason: string }[];
  }[];
};

const plan = (seats: Seat[]): Plan => {
  const out = execFileSync('node', [STOWWORK], {
    input: JSON.stringify({ staleSec: STALE, seats }),
  });
  // the cast crosses the child-process boundary: the plan's shape is the contract of stowwork.mjs,
  // so a renamed field fails the assertions that read it. a schema parse would restate that shape.
  return JSON.parse(out.toString()) as Plan;
};

const stowedPids = (
  result: Plan,
  target = 'directive:book-a-lesson',
): number[] => {
  const found = result.targets.find((t) => t.target === target);
  if (!found)
    throw new MalfunctionError('the plan has no such target', {
      target,
      targets: Array.from(result.targets, (t) => t.target),
    });
  return Array.from(found.stow, (s) => s.pid).sort();
};

const eyes = { eyes: true, fire: false, urgent: false };
const fire = { eyes: false, fire: true, urgent: false };
const urgent = { eyes: false, fire: false, urgent: true };

describe('stowwork', () => {
  given('[case1] four brains on a bound of two', () => {
    when('[t0] every brain is idle', () => {
      then('the two coldest are stowed, over-budget', () => {
        const result = plan([
          genSeat({ pid: 1, idleSec: 100 }),
          genSeat({ pid: 2, idleSec: 900 }),
          genSeat({ pid: 3, idleSec: 500 }),
          genSeat({ pid: 4, idleSec: 10 }),
        ]);
        expect(stowedPids(result)).toEqual([2, 3]);
        expect(result.targets[0]?.stow[0]?.reason).toEqual('over-budget');
        expect(result.blocked).toEqual([]);
      });
    });

    when('[t1] the coldest brain is shielded', () => {
      then('it is kept and the next coldest goes', () => {
        const result = plan([
          genSeat({ pid: 1, idleSec: 100 }),
          genSeat({ pid: 2, idleSec: 900, shields: eyes }),
          genSeat({ pid: 3, idleSec: 500 }),
          genSeat({ pid: 4, idleSec: 10 }),
        ]);
        expect(stowedPids(result)).toEqual([1, 3]);
      });
    });

    when('[t2] every brain is shielded', () => {
      then('none is stowed and the target is blocked', () => {
        const result = plan([
          genSeat({ pid: 1, busy: true }),
          genSeat({ pid: 2, shields: fire }),
          genSeat({ pid: 3, shields: urgent }),
          genSeat({ pid: 4, shields: eyes }),
        ]);
        expect(stowedPids(result)).toEqual([]);
        expect(result.blocked).toEqual(['directive:book-a-lesson']);
      });
    });
  });

  given('[case2] a brain idle past the stale bound', () => {
    when('[t0] the target is under its bound', () => {
      then('it is stowed as stale; a shielded stale brain is kept', () => {
        const result = plan([
          genSeat({ pid: 1, idleSec: STALE + 1 }),
          genSeat({ pid: 2, idleSec: STALE + 1, busy: true }),
        ]);
        expect(stowedPids(result)).toEqual([1]);
        expect(result.targets[0]?.stow[0]?.reason).toEqual('stale');
      });
    });
  });

  given('[case3] foreman and reviewer seats', () => {
    when('[t0] the crew is remote', () => {
      then('its duct seats are never chosen, even over bound', () => {
        const result = plan([
          genSeat({
            pid: 1,
            tree: 'a',
            seat: 'foreman',
            idleSec: 900,
            bound: 1,
          }),
          genSeat({
            pid: 2,
            tree: 'a',
            seat: 'reviewer',
            idleSec: 800,
            bound: 1,
          }),
          genSeat({
            pid: 3,
            tree: 'a',
            seat: 'worker',
            idleSec: 100,
            bound: 1,
          }),
        ]);
        expect(stowedPids(result)).toEqual([3]);
        expect(result.blocked).toEqual(['directive:book-a-lesson']);
      });
    });

    when('[t1] the crew is local', () => {
      then('a duct seat is spared while workers can meet the bound', () => {
        const result = plan([
          genSeat({
            pid: 1,
            tree: 'a',
            reach: 'local',
            seat: 'foreman',
            idleSec: 900,
            bound: 1,
          }),
          genSeat({
            pid: 2,
            tree: 'a',
            reach: 'local',
            seat: 'worker',
            idleSec: 100,
            bound: 1,
          }),
          genSeat({
            pid: 3,
            tree: 'b',
            reach: 'local',
            seat: 'worker',
            idleSec: 50,
            bound: 1,
          }),
        ]);
        expect(stowedPids(result)).toEqual([2, 3]);
      });
      then(
        'a duct seat goes only with the last other live seat of its crew',
        () => {
          const result = plan([
            genSeat({
              pid: 1,
              tree: 'a',
              reach: 'local',
              seat: 'foreman',
              idleSec: 900,
              bound: 0,
            }),
            genSeat({
              pid: 2,
              tree: 'a',
              reach: 'local',
              seat: 'worker',
              idleSec: 100,
              bound: 0,
              busy: true,
            }),
          ]);
          expect(stowedPids(result)).toEqual([]);
          const freed = plan([
            genSeat({
              pid: 1,
              tree: 'a',
              reach: 'local',
              seat: 'foreman',
              idleSec: 900,
              bound: 0,
            }),
            genSeat({
              pid: 2,
              tree: 'a',
              reach: 'local',
              seat: 'worker',
              idleSec: 100,
              bound: 0,
            }),
          ]);
          expect(stowedPids(freed)).toEqual([1, 2]);
        },
      );
      then('a duct seat stays while a worker of its crew is kept', () => {
        const result = plan([
          genSeat({
            pid: 1,
            tree: 'a',
            reach: 'local',
            seat: 'foreman',
            idleSec: 900,
            bound: 2,
          }),
          genSeat({
            pid: 2,
            tree: 'a',
            reach: 'local',
            seat: 'worker',
            idleSec: 100,
            bound: 2,
            busy: true,
          }),
          genSeat({
            pid: 3,
            tree: 'b',
            reach: 'local',
            seat: 'worker',
            idleSec: 50,
            bound: 2,
          }),
        ]);
        expect(stowedPids(result)).toEqual([3]);
      });
    });
  });

  given('[case4] a target with no bound', () => {
    when('[t0] brains are fresh', () => {
      then('none is stowed', () => {
        const result = plan([
          genSeat({ pid: 1, bound: null }),
          genSeat({ pid: 2, bound: null }),
        ]);
        expect(stowedPids(result)).toEqual([]);
      });
    });
  });

  given('[case5] a facts shape that is unknown', () => {
    when('[t0] a seat has an unknown reach', () => {
      then('the run stops with exit 2', () => {
        let thrown: unknown = null;
        try {
          plan([genSeat({ pid: 1, reach: 'moon' })]);
        } catch (error) {
          thrown = error;
        }
        // an exec failure carries the exit status; any other fault re-surfaces
        if (typeof thrown !== 'object' || thrown === null) throw thrown;
        if (!('status' in thrown)) throw thrown;
        expect(thrown.status).toEqual(2);
      });
    });
  });
});
