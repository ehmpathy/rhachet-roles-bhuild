import { MalfunctionError } from 'helpful-errors';
import { getError, given, then, useThen, when } from 'test-fns';

import { asBulletinWakeStdout } from './asBulletinWakeStdout';
import { genBulletinWakeDaemons } from './genBulletinWakeDaemons';

type DaemonBehavior = 'FOUND' | 'STARTED' | 'UNCONFIRMED' | 'fault' | 'defect';

/**
 * .what = a daemon starter whose outcome per tree is set by the test
 */
const asContext = (input: { behaviorOf: Record<string, DaemonBehavior> }) => ({
  genPhoneDaemon: async (call: { treeDir: string }) => {
    const behavior = input.behaviorOf[call.treeDir];
    if (behavior === 'fault')
      throw new MalfunctionError('daemon lock unwritable', {
        treeDir: call.treeDir,
        hint: "this tree's behavior is 'fault'; use 'STARTED' for a daemon that starts",
      });
    if (behavior === 'defect')
      throw new TypeError('cannot read lock of undefined');
    if (!behavior)
      throw new MalfunctionError('this tree has no behavior in the test', {
        treeDir: call.treeDir,
        hint: 'name every tree in behaviorOf',
      });
    return { outcome: behavior };
  },
});

describe('genBulletinWakeDaemons', () => {
  given('[case1] trees whose daemons are found or started', () => {
    when('[t0] the daemons are summoned', () => {
      const result = useThen('it names no fault', async () =>
        genBulletinWakeDaemons(
          { treeDirs: ['/trees/svc-lessons', '/trees/svc-boards'] },
          asContext({
            behaviorOf: {
              '/trees/svc-lessons': 'FOUND',
              '/trees/svc-boards': 'STARTED',
            },
          }),
        ),
      );
      then('the faults are empty', () => {
        expect(result.faults).toEqual([]);
      });
    });
  });

  given(
    '[case2] a daemon that does not confirm, and one whose start faults',
    () => {
      when('[t0] the daemons are summoned', () => {
        const result = useThen('it names each tree, and goes on', async () =>
          genBulletinWakeDaemons(
            {
              treeDirs: [
                '/trees/svc-lessons',
                '/trees/svc-boards',
                '/trees/svc-tides',
              ],
            },
            asContext({
              behaviorOf: {
                '/trees/svc-lessons': 'UNCONFIRMED',
                '/trees/svc-boards': 'fault',
                '/trees/svc-tides': 'STARTED',
              },
            }),
          ),
        );
        then('each fault is one line that names its seats by tree name', () => {
          expect(result.faults.length).toEqual(2);
          expect(result.faults[0]).toEqual(
            'the seats of svc-lessons: the phone daemon did not start',
          );
          expect(result.faults[1]).toContain(
            'the seats of svc-boards: the phone daemon did not start (',
          );
          expect(result.faults[0]).not.toContain('/trees/');
          expect(result.faults[1]).toContain('daemon lock unwritable');
        });
      });
    },
  );

  given(
    '[case4] a daemon that does not start, rendered as the poster reads it',
    () => {
      when('[t0] the daemon faults flow into the wake output', () => {
        const result = useThen('it renders one line per tree', async () => {
          const { faults } = await genBulletinWakeDaemons(
            { treeDirs: ['/trees/svc-lessons', '/trees/svc-boards'] },
            asContext({
              behaviorOf: {
                '/trees/svc-lessons': 'UNCONFIRMED',
                '/trees/svc-boards': 'fault',
              },
            }),
          );
          return asBulletinWakeStdout({
            woken: ['director in svc-lessons', 'director in svc-boards'],
            faults,
          });
        });
        then(
          'each tree is one plain line, its glyph once, with no dump',
          () => {
            expect(result.stderr).toEqual([
              '💥 MalfunctionError: posted, but could not wake the seats of svc-lessons: the phone daemon did not start. it sees the post at its next prompt',
              '💥 MalfunctionError: posted, but could not wake the seats of svc-boards: the phone daemon did not start (daemon lock unwritable). it sees the post at its next prompt',
            ]);
          },
        );
        then('the composed output matches its snapshot', () => {
          expect(result).toMatchSnapshot();
        });
      });
    },
  );

  given('[case3] a daemon start that throws a defect', () => {
    when('[t0] the daemons are summoned', () => {
      then('it halts loud, as the defect it is', async () => {
        const error = await getError(
          genBulletinWakeDaemons(
            { treeDirs: ['/trees/svc-lessons'] },
            asContext({ behaviorOf: { '/trees/svc-lessons': 'defect' } }),
          ),
        );
        expect(error).toBeInstanceOf(TypeError);
      });
    });
  });
});
