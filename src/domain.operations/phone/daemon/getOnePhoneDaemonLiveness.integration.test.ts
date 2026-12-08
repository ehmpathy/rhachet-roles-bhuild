import { promises as fs } from 'fs';
import { MalfunctionError } from 'helpful-errors';
import { genTempDir, given, then, useThen, when } from 'test-fns';

import { daoPhoneDaemon } from '@src/access/daos/daoPhoneDaemon';

import { getOnePhoneDaemonLiveness } from './getOnePhoneDaemonLiveness';

/**
 * .what = a pid no live process owns: past the kernel's pid cap on any linux box
 */
const PID_DEAD = 2_147_483_000;

describe('getOnePhoneDaemonLiveness', () => {
  given('[case1] a tree with no daemon lock', () => {
    when('[t0] its liveness is read', () => {
      const result = useThen('it reads', async () => ({
        liveness: await getOnePhoneDaemonLiveness({
          treeDir: genTempDir({ slug: 'phone-liveness-case1' }),
        }),
      }));

      then('the daemon is DOWN', () => {
        expect(result.liveness).toEqual('DOWN');
      });
    });
  });

  given('[case2] a tree whose lock names a live pid', () => {
    when('[t0] its liveness is read', () => {
      const result = useThen('it reads', async () => {
        const treeDir = genTempDir({ slug: 'phone-liveness-case2' });
        await daoPhoneDaemon.gen({ treeDir, pid: process.pid });
        return { liveness: await getOnePhoneDaemonLiveness({ treeDir }) };
      });

      then('the daemon is LIVE', () => {
        expect(result.liveness).toEqual('LIVE');
      });
    });
  });

  given('[case3] a tree whose lock names a dead pid', () => {
    when('[t0] its liveness is read', () => {
      const result = useThen('it reads', async () => {
        const treeDir = genTempDir({ slug: 'phone-liveness-case3' });
        await daoPhoneDaemon.gen({ treeDir, pid: process.pid });
        const lock = await daoPhoneDaemon.getOne({ treeDir });
        if (!lock)
          throw new MalfunctionError(
            'the lock was not written, so case3 can not stage a stale one',
            {
              treeDir,
            },
          );
        await fs.writeFile(lock.path, `${PID_DEAD}\n`);
        return {
          liveness: await getOnePhoneDaemonLiveness({ treeDir }),
          lockPath: lock.path,
        };
      });

      then('a stale lock reads DOWN, never LIVE', () => {
        expect(result.liveness).toEqual('DOWN');
      });

      then('the lock it read is the one this case staged', () => {
        expect(result.lockPath.endsWith('daemon.lock')).toEqual(true);
      });
    });
  });
});
