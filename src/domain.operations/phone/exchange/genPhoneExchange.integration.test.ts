import { existsSync, promises as fs } from 'fs';
import { MalfunctionError } from 'helpful-errors';
import { join } from 'path';
import { genTempDir, given, then, useThen, when } from 'test-fns';

import { daoPhoneExchange } from '@src/access/daos/daoPhoneExchange';
import { setProcessSignal } from '@src/infra/process/setProcessSignal';

import { genPhoneExchange } from './genPhoneExchange';

const LAPTOP = 'pop-os';
const GROVE = 'grove-sandpine-v20260901';

/**
 * .what = a stand-in exchange: it claims the lock with its pid, logs each SIGHUP, and exits on
 *         SIGTERM; it reads the exchange dir from its one arg, by absolute path, as the real one
 *         reads its dirs, since its cwd is the caller's (rule.forbid.cwd-override)
 */
const PROGRAM_STANDIN = [
  "const fs = require('fs');",
  "const { join } = require('path');",
  'const dir = process.argv[1];',
  "process.on('SIGHUP', () => fs.appendFileSync(join(dir, 'hup.log'), 'hup\\n'));",
  "process.on('SIGTERM', () => process.exit(0));",
  "fs.writeFileSync(join(dir, 'exchange.lock'), process.pid + '\\n');",
  'setInterval(() => {}, 1000);',
].join(' ');

/**
 * .what = waits until a check passes, or fails loud after a bound
 */
const waitUntil = async (
  check: () => boolean | Promise<boolean>,
  boundMs = 10_000,
): Promise<void> => {
  const until = Date.now() + boundMs;
  while (!(await check())) {
    if (Date.now() > until)
      throw new MalfunctionError('the check did not pass in time', {
        boundMs,
        hint: 'read the exchange log under the scene temp dir for the step that stalled; on a loaded grove, widen boundMs',
      });
    await new Promise((done) => setTimeout(done, 25));
  }
};

const genScene = (input: { slug: string; groves: string[] }) => {
  const root = genTempDir({ slug: input.slug });
  const exchangeDir = join(root, 'exchange');
  const context = {
    forestDir: join(root, 'forest'),
    groveSelf: LAPTOP,
    sdkGroveList: {
      getAll: async () => ({ groves: input.groves, unreadable: [] }),
    },
  };
  return { exchangeDir, context };
};

describe('genPhoneExchange', () => {
  given('[case1] a laptop whose forest names no grove but itself (F24)', () => {
    when('[t0] the exchange is findserted', () => {
      const result = useThen('none is started', async () => {
        const scene = genScene({
          slug: 'phone-exchange-gen-c1',
          groves: [LAPTOP],
        });
        const found = await genPhoneExchange(
          {
            exchangeDir: scene.exchangeDir,
            spawn: {
              program: PROGRAM_STANDIN,
              args: [scene.exchangeDir],
              env: process.env,
            },
          },
          scene.context,
        );
        return {
          found,
          lock: await daoPhoneExchange.getOne({
            exchangeDir: scene.exchangeDir,
          }),
        };
      });

      then('the outcome is NONE, and no lock is written', () => {
        expect(result.found).toEqual({
          lock: null,
          outcome: 'NONE',
          unreadable: [],
        });
        expect(result.lock).toBeNull();
      });
    });
  });

  given('[case2] a laptop whose forest names a grove (i012)', () => {
    when(
      '[t0] the exchange is findserted, then findserted again while it runs',
      () => {
        const result = useThen('one starts, then it reconciles', async () => {
          const scene = genScene({
            slug: 'phone-exchange-gen-c2',
            groves: [LAPTOP, GROVE],
          });
          const spawn = {
            program: PROGRAM_STANDIN,
            args: [scene.exchangeDir],
            env: process.env,
          };
          const first = await genPhoneExchange(
            { exchangeDir: scene.exchangeDir, spawn },
            scene.context,
          );
          // stop the stand-in on every path, so a failed check leaves no process behind
          try {
            const second = await genPhoneExchange(
              { exchangeDir: scene.exchangeDir, spawn },
              scene.context,
            );
            const hupPath = join(scene.exchangeDir, 'hup.log');
            await waitUntil(() => existsSync(hupPath));
            const hups = await fs.readFile(hupPath, 'utf8');
            return { first, second, hups };
          } finally {
            if (first.lock?.pid)
              setProcessSignal({ pid: first.lock.pid, signal: 'SIGTERM' });
          }
        });

        then('the first start is seen LIVE with its pid', () => {
          expect(result.first.outcome).toEqual('STARTED');
          expect(result.first.lock).toMatchObject({ status: 'LIVE' });
          expect(result.first.lock?.pid).toBeGreaterThan(0);
        });

        then('the second finds it, and sends one reconcile signal', () => {
          expect(result.second.outcome).toEqual('RECONCILED');
          expect(result.second.lock?.pid).toEqual(result.first.lock?.pid);
          expect(result.hups).toEqual('hup\n');
        });
      },
    );
  });

  given('[case3] a stale lock, left by an exchange that died', () => {
    when(
      '[t0] the forest names no grove, and the exchange is findserted',
      () => {
        const result = useThen('the stale lock is not signalled', async () => {
          const scene = genScene({ slug: 'phone-exchange-gen-c3', groves: [] });
          await fs.mkdir(scene.exchangeDir, { recursive: true });
          await fs.writeFile(
            join(scene.exchangeDir, 'exchange.lock'),
            '2147483646\n',
          );
          return genPhoneExchange(
            {
              exchangeDir: scene.exchangeDir,
              spawn: {
                program: PROGRAM_STANDIN,
                args: [scene.exchangeDir],
                env: process.env,
              },
            },
            scene.context,
          );
        });

        then('the outcome is NONE', () => {
          expect(result).toEqual({
            lock: null,
            outcome: 'NONE',
            unreadable: [],
          });
        });
      },
    );
  });

  given('[case4] a forest whose one other record can not be read', () => {
    when('[t0] the exchange is findserted', () => {
      const result = useThen(
        'none is started, and the record is named',
        async () => {
          const scene = genScene({
            slug: 'phone-exchange-gen-c4',
            groves: [LAPTOP],
          });
          return genPhoneExchange(
            {
              exchangeDir: scene.exchangeDir,
              spawn: {
                program: PROGRAM_STANDIN,
                args: [scene.exchangeDir],
                env: process.env,
              },
            },
            {
              ...scene.context,
              sdkGroveList: {
                getAll: async () => ({ groves: [LAPTOP], unreadable: [GROVE] }),
              },
            },
          );
        },
      );

      then('the outcome is NONE, and it names the unreadable record', () => {
        expect(result).toEqual({
          lock: null,
          outcome: 'NONE',
          unreadable: [GROVE],
        });
      });
    });
  });

  given(
    '[case5] an exchange spawned that exits before it claims its lock',
    () => {
      when('[t0] the exchange is findserted', () => {
        // .note = this case waits out the full start bound (30s), since no lock ever shows
        const result = useThen('the start is not confirmed', async () => {
          const scene = genScene({
            slug: 'phone-exchange-gen-c5',
            groves: [LAPTOP, GROVE],
          });
          return genPhoneExchange(
            {
              exchangeDir: scene.exchangeDir,
              spawn: {
                program: 'process.exit(0);',
                args: [scene.exchangeDir],
                env: process.env,
              },
            },
            scene.context,
          );
        });

        then('the outcome is UNCONFIRMED, with no lock to name', () => {
          expect(result).toEqual({
            lock: null,
            outcome: 'UNCONFIRMED',
            unreadable: [],
          });
        });
      });
    },
  );
});
