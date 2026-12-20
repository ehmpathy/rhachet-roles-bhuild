import { promises as fs } from 'fs';
import { join } from 'path';
import { genTempDir, given, then, useThen, when } from 'test-fns';

import { genPidLock } from './genPidLock';
import { getOnePidLock } from './getOnePidLock';
import { getOneProcessStart } from './getOneProcessStart';

/**
 * .what = a pid no live process owns
 * .why = a stale lock is one whose pid is gone; the max pid on linux is far below this
 */
const PID_GONE = 2_147_483_000;

describe('genPidLock', () => {
  given('[case1] no lock', () => {
    when('[t0] two owners claim it', () => {
      const result = useThen('only the first wins', async () => {
        const path = join(genTempDir({ slug: 'pid-lock-case1' }), 'x.lock');
        const first = await genPidLock({ path, bytes: `${process.pid}\n` });
        const second = await genPidLock({ path, bytes: `${process.ppid}\n` });
        return { first, second, lock: await getOnePidLock({ path }) };
      });

      then('the first claims it, the second is refused', () => {
        expect(result.first).toEqual(true);
        expect(result.second).toEqual(false);
      });

      then('the lock names the first pid, live', () => {
        expect(result.lock).toMatchObject({ pid: process.pid, isLive: true });
      });
    });
  });

  given('[case2] a lock whose pid is gone', () => {
    when('[t0] a new owner claims it', () => {
      const result = useThen('it is reclaimed', async () => {
        const path = join(genTempDir({ slug: 'pid-lock-case2' }), 'x.lock');
        await genPidLock({ path, bytes: `${PID_GONE}\n` });
        const before = await getOnePidLock({ path });
        const claimed = await genPidLock({ path, bytes: `${process.pid}\n` });
        return { before, claimed, after: await getOnePidLock({ path }) };
      });

      then('the old lock reads stale', () => {
        expect(result.before).toMatchObject({ pid: PID_GONE, isLive: false });
      });

      then('the new owner claims it', () => {
        expect(result.claimed).toEqual(true);
        expect(result.after).toMatchObject({ pid: process.pid, isLive: true });
      });
    });
  });

  given('[case3] a lock with no pid yet', () => {
    when('[t0] it was just created', () => {
      const result = useThen('it reads live', async () => {
        const path = join(genTempDir({ slug: 'pid-lock-case3a' }), 'x.lock');
        await fs.writeFile(path, '');
        const claimed = await genPidLock({ path, bytes: `${process.pid}\n` });
        return { lock: await getOnePidLock({ path }), claimed };
      });

      then('a young empty lock reads live, so no second owner takes it', () => {
        expect(result.lock).toMatchObject({ pid: null, isLive: true });
        expect(result.claimed).toEqual(false);
      });
    });

    when('[t1] it is older than the window a pid write takes', () => {
      const result = useThen('it reads stale and is reclaimed', async () => {
        const path = join(genTempDir({ slug: 'pid-lock-case3b' }), 'x.lock');
        await fs.writeFile(path, '');
        const past = new Date(Date.now() - 60 * 1000);
        await fs.utimes(path, past, past);
        const before = await getOnePidLock({ path });
        const claimed = await genPidLock({ path, bytes: `${process.pid}\n` });
        return { before, claimed, after: await getOnePidLock({ path }) };
      });

      then('the old empty lock reads stale', () => {
        expect(result.before).toMatchObject({ pid: null, isLive: false });
      });

      then('a new owner claims it', () => {
        expect(result.claimed).toEqual(true);
        expect(result.after).toMatchObject({ pid: process.pid, isLive: true });
      });
    });
  });

  given(
    '[case5] two reclaimers of one stale lock, the slower one behind',
    () => {
      when(
        '[t0] the slower acts on its earlier read, after the faster claimed',
        () => {
          const result = useThen('the faster keeps its lock', async () => {
            const path = join(genTempDir({ slug: 'pid-lock-case5' }), 'x.lock');
            await genPidLock({ path, bytes: `${PID_GONE}\n` });
            const readSlow = await getOnePidLock({ path });

            // the faster reclaimer wins: the file now has its fresh bytes
            const claimedFast = await genPidLock({
              path,
              bytes: `${process.pid}\n`,
            });

            // the slower one acts on the stale read it made before the faster won
            const claimedSlow = await genPidLock(
              { path, bytes: `${process.ppid}\n` },
              { getOnePidLock: async () => readSlow },
            );
            return {
              claimedFast,
              claimedSlow,
              bytesAfter: await fs.readFile(path, 'utf8'),
            };
          });

          then(
            'the slower one is refused, and the fresh lock is untouched',
            () => {
              expect(result.claimedFast).toEqual(true);
              expect(result.claimedSlow).toEqual(false);
              expect(result.bytesAfter).toMatch(
                new RegExp(`^${process.pid}\\n`),
              );
            },
          );
        },
      );
    },
  );

  given('[case6] a lock whose pid a stranger now uses', () => {
    when(
      '[t0] the pid is alive, but its process start differs from the one recorded',
      () => {
        const result = useThen('it reads stale and is reclaimed', async () => {
          const path = join(genTempDir({ slug: 'pid-lock-case6' }), 'x.lock');
          await fs.writeFile(
            path,
            `${process.pid}\nstarted: Thu Jan  1 00:00:00 1970\n`,
          );
          const before = await getOnePidLock({ path });
          const claimed = await genPidLock({ path, bytes: `${process.pid}\n` });
          return { before, claimed, after: await getOnePidLock({ path }) };
        });

        then('the reused pid reads stale, not as the owner', () => {
          expect(result.before).toMatchObject({
            pid: process.pid,
            isLive: false,
          });
        });

        then(
          'a new claim records its own process start, and reads live',
          () => {
            expect(result.claimed).toEqual(true);
            expect(result.after?.bytes).toEqual(
              `${process.pid}\nstarted: ${getOneProcessStart({ pid: process.pid })}\n`,
            );
            expect(result.after).toMatchObject({ isLive: true });
          },
        );
      },
    );
  });

  given('[case4] no lock file', () => {
    when('[t0] it is read', () => {
      const result = useThen('it reads as absent', async () => {
        const path = join(genTempDir({ slug: 'pid-lock-case4' }), 'x.lock');
        return { lock: await getOnePidLock({ path }) };
      });

      then('the read is null', () => {
        expect(result.lock).toBeNull();
      });
    });
  });
});
