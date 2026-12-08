import { MalfunctionError } from 'helpful-errors';
import { given, then, useThen, when } from 'test-fns';

import type { PhoneTreeClone } from '@src/domain.objects/phone/PhoneTreeClone';

import type { PhoneContext } from '../PhoneContext';
import { getOnePhoneSelfAtStop } from './getOnePhoneSelfAtStop';

const TREE = '/git/svc-lessons.beav.feat-book-a-lesson';
const SERIAL_MECHANIC = '9a2d7c11-3b4e-4e15-a6c3-71f20e4d9c06';
const SERIAL_SLUGLESS = '4c1e8b27-6a0f-4e15-a6c3-71f20e4d9c05';

const ROSTER: PhoneTreeClone[] = [
  {
    serial: SERIAL_MECHANIC,
    slug: 'mechanic',
    reachState: 'LIVE',
    spawnedAt: null,
  },
  { serial: SERIAL_SLUGLESS, slug: null, reachState: 'LIVE', spawnedAt: null },
];

/**
 * .what = a context whose roster read answers as the case needs: a roster, or a fault
 */
const genContext = (input: {
  read: PhoneTreeClone[] | Error;
}): {
  groveSelf: PhoneContext['groveSelf'];
  sdkClone: Pick<PhoneContext['sdkClone'], 'getAllClones'>;
} => ({
  groveSelf: 'bert-laptop',
  sdkClone: {
    getAllClones: async () => {
      if (input.read instanceof Error) throw input.read;
      return input.read;
    },
  },
});

const run = (input: {
  serial: string | null;
  read: PhoneTreeClone[] | Error;
}) =>
  getOnePhoneSelfAtStop(
    { serial: input.serial, treeDir: TREE },
    genContext({ read: input.read }),
  );

describe('getOnePhoneSelfAtStop', () => {
  given('[case1] a shell with no serial', () => {
    when('[t0] the stop runs', () => {
      const seat = useThen('it names the gap', async () =>
        run({ serial: null, read: ROSTER }),
      );
      then('the seat is unnamed, for no serial, with no roster read', () => {
        expect(seat).toEqual({
          kind: 'unnamed',
          why: { kind: 'no-serial' },
          roster: null,
        });
      });
    });
  });

  given('[case2] a roster read that outlasts its deadline', () => {
    when('[t0] the stop runs', () => {
      const seat = useThen('it names the gap', async () =>
        run({
          serial: SERIAL_MECHANIC,
          read: new MalfunctionError(
            'rhachet clone list outlasted its deadline',
            { timedOut: true, timeoutMs: 20000 },
          ),
        }),
      );
      then(
        'the seat is unnamed, the roster slow, with its serial and the deadline the read ran',
        () => {
          expect(seat).toMatchObject({
            kind: 'unnamed',
            why: {
              kind: 'roster-slow',
              serial: SERIAL_MECHANIC,
              timeout: { milliseconds: 20000 },
            },
            roster: null,
          });
        },
      );
    });
  });

  given('[case3] a roster read that fails', () => {
    when('[t0] the stop runs, the fault carries its exit code', () => {
      const seat = useThen('it names the gap', async () =>
        run({
          serial: SERIAL_MECHANIC,
          read: new MalfunctionError('rhachet clone list failed', {
            exitCode: 1,
            stderr: '\nrhachet: the clone registry is locked\nat line 2',
          }),
        }),
      );
      then(
        'the why carries the words, the exit, the first stderr line, and the serial; no class',
        () => {
          expect(seat).toMatchObject({
            kind: 'unnamed',
            why: {
              kind: 'roster-failed',
              serial: SERIAL_MECHANIC,
              line: 'rhachet clone list failed (exit 1: rhachet: the clone registry is locked)',
            },
          });
        },
      );
    });

    when('[t1] the stop runs, the fault carries no exit code', () => {
      const seat = useThen('it names the gap', async () =>
        run({
          serial: SERIAL_MECHANIC,
          read: new MalfunctionError('rhachet clone list failed', {
            stderr: 'rhachet: the clone registry is locked',
          }),
        }),
      );
      then('the why carries the words and the first stderr line', () => {
        expect(seat).toMatchObject({
          why: {
            kind: 'roster-failed',
            line: 'rhachet clone list failed (rhachet: the clone registry is locked)',
          },
        });
      });
    });
  });

  given('[case4] a fault that is no malfunction', () => {
    when('[t0] the stop runs', () => {
      then('it throws, for the cli to name as a fault', async () => {
        await expect(
          run({ serial: SERIAL_MECHANIC, read: new TypeError('boom') }),
        ).rejects.toThrow('boom');
      });
    });
  });

  given('[case5] a serial the roster does not name', () => {
    when('[t0] the stop runs', () => {
      const seat = useThen('it names the gap', async () =>
        run({ serial: 'ffffffff-0000', read: ROSTER }),
      );
      then('the seat is unnamed, absent, with the roster kept', () => {
        expect(seat).toMatchObject({
          kind: 'unnamed',
          why: { kind: 'absent', serial: 'ffffffff-0000' },
          roster: ROSTER,
        });
      });
    });
  });

  given('[case6] a serial the roster names', () => {
    when('[t0] with a slug', () => {
      const seat = useThen('it finds the seat', async () =>
        run({ serial: SERIAL_MECHANIC, read: ROSTER }),
      );
      then('the seat is named, keyed by its slug', () => {
        expect(seat.kind).toEqual('named');
        if (seat.kind !== 'named') throw new Error('seat is not named');
        expect(seat.self.address.clone).toEqual('mechanic');
      });
    });
    when('[t1] with no slug', () => {
      const seat = useThen('it finds the seat', async () =>
        run({ serial: SERIAL_SLUGLESS, read: ROSTER }),
      );
      then('the seat is slugless, keyed by its serial', () => {
        expect(seat.kind).toEqual('slugless');
        if (seat.kind !== 'slugless') throw new Error('seat is not slugless');
        expect(seat.self.address.clone).toEqual(SERIAL_SLUGLESS);
      });
    });
  });
});
