import { promises as fs } from 'fs';
import { join } from 'path';
import { genTempDir, given, then, useThen, when } from 'test-fns';

import { daoPhoneDaemon } from './index';

/**
 * .what = a pid no live process has
 * .why = a stale lock is one whose pid is gone; the max pid on linux is far below this
 */
const PID_GONE = 2_147_483_000;

const VERSION = '0.27.0';

// .note = no case asserts a self-ignored cache (`.gitignore` of `*`) around the lock: the daemon dir
//         sits under HOME, outside every repo (getOnePhoneDaemonDir), so the lock can never be staged.
//         the guarantee a gitignore once gave is now given by location

describe('daoPhoneDaemon', () => {
  given('[case1] a grove with no daemon', () => {
    when('[t0] two daemons claim the lock', () => {
      const result = useThen('only the first wins', async () => {
        const daemonDir = join(
          genTempDir({ slug: 'dao-phone-daemon-case1' }),
          'phone.daemon',
        );
        const first = await daoPhoneDaemon.gen({
          daemonDir,
          pid: process.pid,
          version: VERSION,
        });
        const second = await daoPhoneDaemon.gen({
          daemonDir,
          pid: process.pid + 1,
          version: VERSION,
        });
        const lock = await daoPhoneDaemon.getOne({ daemonDir });
        return { first, second, lock };
      });

      then('the first claims it', () => {
        expect(result.first).toEqual(true);
      });

      then('the second leaves it to the first', () => {
        expect(result.second).toEqual(false);
      });

      then(
        'the lock names the first pid, its protocol, and its version, LIVE',
        () => {
          expect(result.lock).toMatchObject({
            pid: process.pid,
            state: 'LIVE',
            protocol: 2,
            version: VERSION,
          });
        },
      );
    });
  });

  given(
    '[case1b] a lock a newer writer wrote, with a line after its pid',
    () => {
      when('[t0] the lock is read', () => {
        const result = useThen('it reads by its pid alone', async () => {
          const daemonDir = join(
            genTempDir({ slug: 'dao-phone-daemon-case1b' }),
            'phone.daemon',
          );
          await daoPhoneDaemon.gen({
            daemonDir,
            pid: process.pid,
            version: VERSION,
          });
          const lock = await daoPhoneDaemon.getOne({ daemonDir });
          await fs.writeFile(
            lock!.path,
            `${process.ppid}\nprotocol: 9\nversion: 9.0.0\nfuture: field\n`,
          );
          return { lockNewer: await daoPhoneDaemon.getOne({ daemonDir }) };
        });

        then(
          'a live owner reads LIVE, never STALE, so no second daemon starts',
          () => {
            expect(result.lockNewer).toMatchObject({
              pid: process.ppid,
              state: 'LIVE',
              protocol: 9,
              version: '9.0.0',
            });
          },
        );
      });
    },
  );

  given('[case1c] a lock this daemon writes', () => {
    when('[t0] its bytes are read', () => {
      const result = useThen(
        'they name the pid, the protocol, and the version',
        async () => {
          const daemonDir = join(
            genTempDir({ slug: 'dao-phone-daemon-case1c' }),
            'phone.daemon',
          );
          await daoPhoneDaemon.gen({
            daemonDir,
            pid: process.pid,
            version: VERSION,
          });
          const lock = await daoPhoneDaemon.getOne({ daemonDir });
          return { bytes: await fs.readFile(lock!.path, 'utf8') };
        },
      );

      then('the lines after the pid let a later release tell it apart', () => {
        expect(result.bytes).toEqual(
          `${process.pid}\nprotocol: 2\nversion: ${VERSION}\n`,
        );
      });
    });
  });

  given('[case2] a lock whose pid is gone', () => {
    when('[t0] a new daemon claims the lock', () => {
      const result = useThen('the stale lock is reclaimed', async () => {
        const daemonDir = join(
          genTempDir({ slug: 'dao-phone-daemon-case2' }),
          'phone.daemon',
        );
        await daoPhoneDaemon.gen({
          daemonDir,
          pid: PID_GONE,
          version: VERSION,
        });
        const before = await daoPhoneDaemon.getOne({ daemonDir });
        const claimed = await daoPhoneDaemon.gen({
          daemonDir,
          pid: process.pid,
          version: VERSION,
        });
        const after = await daoPhoneDaemon.getOne({ daemonDir });
        return { before, claimed, after };
      });

      then('the old lock reads STALE', () => {
        expect(result.before?.state).toEqual('STALE');
      });

      then('the new daemon claims it', () => {
        expect(result.claimed).toEqual(true);
        expect(result.after).toMatchObject({ pid: process.pid, state: 'LIVE' });
      });
    });
  });

  given('[case3] a lock this pid owns', () => {
    when('[t0] another pid tries to release it, then this pid does', () => {
      const result = useThen('only the owner releases it', async () => {
        const daemonDir = join(
          genTempDir({ slug: 'dao-phone-daemon-case3' }),
          'phone.daemon',
        );
        await daoPhoneDaemon.gen({
          daemonDir,
          pid: process.pid,
          version: VERSION,
        });
        await daoPhoneDaemon.del({ daemonDir, pid: process.pid + 1 });
        const afterOther = await daoPhoneDaemon.getOne({ daemonDir });
        await daoPhoneDaemon.del({ daemonDir, pid: process.pid });
        const afterSelf = await daoPhoneDaemon.getOne({ daemonDir });
        return { afterOther, afterSelf };
      });

      then('another pid can not release it', () => {
        expect(result.afterOther?.pid).toEqual(process.pid);
      });

      then('the owner releases it', () => {
        expect(result.afterSelf).toBeNull();
      });
    });
  });

  given('[case4] a tree that a protocol 1 daemon served', () => {
    when('[t0] its per-tree lock is read', () => {
      const result = useThen('it reads as a protocol 1 lock', async () => {
        const treeDir = genTempDir({ slug: 'dao-phone-daemon-case4' });
        const dir = join(
          treeDir,
          '.agent/.cache/repo=bhuild/role=dispatcher/skill=phone.daemon',
        );
        await fs.mkdir(dir, { recursive: true });
        await fs.writeFile(
          join(dir, 'daemon.lock'),
          `${process.pid}\nprotocol: 1\n`,
        );
        const legacy = await daoPhoneDaemon.getOneOfTree({ treeDir });
        const absent = await daoPhoneDaemon.getOneOfTree({
          treeDir: genTempDir({ slug: 'dao-phone-daemon-case4-none' }),
        });
        return { legacy, absent };
      });

      then('a live per-tree daemon is found, with no version', () => {
        expect(result.legacy).toMatchObject({
          pid: process.pid,
          state: 'LIVE',
          protocol: 1,
          version: null,
        });
      });

      then('a tree no daemon served reads null', () => {
        expect(result.absent).toBeNull();
      });
    });
  });
});
