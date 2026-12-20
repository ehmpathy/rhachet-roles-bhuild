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
 *         SIGTERM; it runs in the exchange dir, as the real one does
 */
const PROGRAM_STANDIN = [
  "const fs = require('fs');",
  "process.on('SIGHUP', () => fs.appendFileSync('hup.log', 'hup\\n'));",
  "process.on('SIGTERM', () => process.exit(0));",
  "fs.writeFileSync('exchange.lock', process.pid + '\\n');",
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
      throw new MalfunctionError('the check did not pass in time', { boundMs });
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
            spawn: { program: PROGRAM_STANDIN, args: [] },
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
        expect(result.found).toEqual({ lock: null, outcome: 'NONE' });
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
          const spawn = { program: PROGRAM_STANDIN, args: [] };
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
              spawn: { program: PROGRAM_STANDIN, args: [] },
            },
            scene.context,
          );
        });

        then('the outcome is NONE', () => {
          expect(result).toEqual({ lock: null, outcome: 'NONE' });
        });
      },
    );
  });
});
