import { type ChildProcess, spawn } from 'child_process';
import { promises as fs } from 'fs';
import { join } from 'path';
import { genTempDir, given, then, useThen, when } from 'test-fns';

import { daoPhoneDaemon } from '@src/access/daos/daoPhoneDaemon';
import { daoPhoneDaemonRegistry } from '@src/access/daos/daoPhoneDaemonRegistry';
import { getOnePhoneCacheDir } from '@src/access/daos/getOnePhoneCacheDir';
import { isPidAlive } from '@src/infra/process/isPidAlive';

import { genPhoneDaemon } from './genPhoneDaemon';

const VERSION = '0.27.0';

/**
 * .what = a spawn that exits before it claims any lock
 * .why = the start path is reached with no real daemon; its wait then reads UNCONFIRMED
 */
const SPAWN_THAT_EXITS = { program: 'process.exit(1)', args: [] };

/**
 * .what = a stand-in process that exits on SIGTERM, as a daemon does at its next loop turn
 */
const genStandIn = async (): Promise<ChildProcess> => {
  const child = spawn(process.execPath, [
    '-e',
    "process.on('SIGTERM', () => process.exit(0)); setInterval(() => {}, 1000); process.stdout.write('ready')",
  ]);
  await new Promise((done) => child.stdout!.once('data', done));
  return child;
};

/**
 * .what = writes a grove lock for a pid, at a protocol and version
 */
const setLockOfPid = async (input: {
  daemonDir: string;
  pid: number;
  version: string;
}) => {
  await fs.mkdir(input.daemonDir, { recursive: true });
  await fs.writeFile(
    join(input.daemonDir, 'daemon.lock'),
    `${input.pid}\nprotocol: 2\nversion: ${input.version}\n`,
  );
};

const genScene = (input: { slug: string }) => {
  const root = genTempDir({ slug: input.slug });
  return {
    daemonDir: join(root, 'phone.daemon'),
    treeDir: join(root, 'svc-lessons.beav.feat-book-a-lesson'),
  };
};

describe('genPhoneDaemon', () => {
  given('[case1] a grove with a live daemon of this release', () => {
    when('[t0] a tree wakes it', () => {
      const result = useThen(
        'it finds the live one, and spawns naught',
        async () => {
          const scene = genScene({ slug: 'phone-daemon-gen-case1' });
          await setLockOfPid({
            daemonDir: scene.daemonDir,
            pid: process.pid,
            version: VERSION,
          });
          const outcome = await genPhoneDaemon({
            ...scene,
            version: VERSION,
            spawn: SPAWN_THAT_EXITS,
          });
          const trees = await daoPhoneDaemonRegistry.getAll({
            daemonDir: scene.daemonDir,
          });
          return { ...outcome, trees, scene };
        },
      );

      then('the outcome is FOUND, with the live lock', () => {
        expect(result.outcome).toEqual('FOUND');
        expect(result.lock?.state).toEqual('LIVE');
        expect(result.lock?.pid).toEqual(process.pid);
      });

      then('the tree is registered, so the daemon serves it', () => {
        expect(result.trees).toEqual([result.scene.treeDir]);
      });
    });
  });

  given(
    '[case2] a grove with no daemon, and a spawn that exits before it claims the lock',
    () => {
      when('[t0] a tree wakes it', () => {
        const result = useThen(
          'it waits out the start, then names it unconfirmed',
          async () => {
            const scene = genScene({ slug: 'phone-daemon-gen-case2' });
            const outcome = await genPhoneDaemon({
              ...scene,
              version: VERSION,
              spawn: SPAWN_THAT_EXITS,
            });
            const log = await fs.readFile(
              daoPhoneDaemon.getOneLogPath(scene),
              'utf8',
            );
            return { ...outcome, log };
          },
        );

        then('the outcome is UNCONFIRMED, with no lock', () => {
          expect(result.outcome).toEqual('UNCONFIRMED');
          expect(result.lock).toEqual(null);
        });

        then('the grove log records the start request', () => {
          expect(result.log).toContain('-- start requested');
        });
      });
    },
  );

  given('[case3] a grove whose live daemon runs an older release', () => {
    when('[t0] a tree of a newer release wakes it', () => {
      const result = useThen(
        'the old daemon is stopped, and a start follows',
        async () => {
          const scene = genScene({ slug: 'phone-daemon-gen-case3' });
          const old = await genStandIn();
          await setLockOfPid({
            daemonDir: scene.daemonDir,
            pid: old.pid!,
            version: '0.26.0',
          });
          const outcome = await genPhoneDaemon({
            ...scene,
            version: VERSION,
            spawn: SPAWN_THAT_EXITS,
          });
          const isOldAlive = isPidAlive({ pid: old.pid! });
          const log = await fs.readFile(
            daoPhoneDaemon.getOneLogPath(scene),
            'utf8',
          );
          return { ...outcome, isOldAlive, log, pidOld: old.pid! };
        },
      );

      then('the old daemon was stopped', () => {
        expect(result.isOldAlive).toEqual(false);
        expect(result.log).toContain('-- takeover requested by version 0.27.0');
      });

      then('the result names the daemon it took over', () => {
        expect(result.tookOver).toEqual({
          pid: result.pidOld,
          version: '0.26.0',
        });
      });

      then('a start was attempted in its place', () => {
        expect(result.log).toContain('-- start requested');
        expect(result.outcome).toEqual('UNCONFIRMED');
      });
    });
  });

  given('[case4] a grove whose live daemon runs a newer release', () => {
    when('[t0] a tree of an older release wakes it', () => {
      const result = useThen('the newer daemon is kept', async () => {
        const scene = genScene({ slug: 'phone-daemon-gen-case4' });
        const newer = await genStandIn();
        await setLockOfPid({
          daemonDir: scene.daemonDir,
          pid: newer.pid!,
          version: '0.28.0',
        });
        const outcome = await genPhoneDaemon({
          ...scene,
          version: VERSION,
          spawn: SPAWN_THAT_EXITS,
        });
        const isNewerAlive = isPidAlive({ pid: newer.pid! });
        newer.kill('SIGKILL');
        return { ...outcome, isNewerAlive };
      });

      then('the outcome is FOUND, and the newer daemon still runs', () => {
        expect(result.outcome).toEqual('FOUND');
        expect(result.isNewerAlive).toEqual(true);
        expect(result.tookOver).toEqual(null);
      });
    });
  });

  given('[case5] a tree a protocol 1 daemon still serves', () => {
    when('[t0] the tree wakes the grove daemon', () => {
      const result = useThen('the per-tree daemon is stopped', async () => {
        const scene = genScene({ slug: 'phone-daemon-gen-case5' });
        const legacy = await genStandIn();
        const dir = join(
          getOnePhoneCacheDir({ treeDir: scene.treeDir }),
          'skill=phone.daemon',
        );
        await fs.mkdir(dir, { recursive: true });
        await fs.writeFile(
          join(dir, 'daemon.lock'),
          `${legacy.pid}\nprotocol: 1\n`,
        );
        await setLockOfPid({
          daemonDir: scene.daemonDir,
          pid: process.pid,
          version: VERSION,
        });
        await genPhoneDaemon({
          ...scene,
          version: VERSION,
          spawn: SPAWN_THAT_EXITS,
        });
        await new Promise((done) => legacy.once('exit', done));
        return { isLegacyAlive: isPidAlive({ pid: legacy.pid! }) };
      });

      then(
        'the grove daemon serves the tree now; the per-tree one exits',
        () => {
          expect(result.isLegacyAlive).toEqual(false);
        },
      );
    });
  });
});
