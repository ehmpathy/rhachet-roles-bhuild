import { promises as fs } from 'fs';
import { MalfunctionError } from 'helpful-errors';
import { join } from 'path';
import { genTempDir, given, then, useThen, when } from 'test-fns';

import { daoPhoneExchange } from '@src/access/daos/daoPhoneExchange';
import { sdkGroveList } from '@src/access/sdks/sdkGroveList';
import { genSdkPhoneGrove } from '@src/access/sdks/sdkPhoneGrove';

import type { PhoneExchangeContext } from './PhoneExchangeContext';
import { runPhoneExchange } from './runPhoneExchange';
import type { PhoneTetherSpans } from './runPhoneTether';

const LAPTOP = 'pop-os';
const GROVE_A = 'grove-sandpine-v20260901';
const GROVE_B = 'grove-sandpine-v20261119';

const SPANS: PhoneTetherSpans = {
  heartbeatMs: 200,
  scanMs: 50,
  redialMinMs: 100,
  redialMaxMs: 400,
  quietBeats: 3,
};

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
        hint: 'read the log lines the scene captured for the step that stalled; on a loaded grove, widen boundMs',
      });
    await new Promise((done) => setTimeout(done, 25));
  }
};

/**
 * .what = signal sources a test fires by hand, as SIGHUP and SIGTERM fire them in the cli
 */
const genSignals = () => {
  const handlers: { reconcile: (() => void)[]; stop: (() => void)[] } = {
    reconcile: [],
    stop: [],
  };
  return {
    signals: {
      onReconcile: (handler: () => void) => handlers.reconcile.push(handler),
      onStop: (handler: () => void) => handlers.stop.push(handler),
    },
    fireReconcile: () => {
      for (const handler of handlers.reconcile) handler();
    },
    fireStop: () => {
      for (const handler of handlers.stop) handler();
    },
  };
};

/**
 * .what = a forest of two groves read by the real list skill, and a stub ssh that runs each
 *         tether on a temp spool
 */
const genScene = async (input: { slug: string }) => {
  const root = genTempDir({ slug: input.slug });
  const forestDir = join(root, 'forest');
  await fs.mkdir(join(forestDir, 'groves'), { recursive: true });
  for (const grove of [GROVE_A, GROVE_B])
    await fs.writeFile(
      join(forestDir, 'groves', `${grove}.json`),
      JSON.stringify({ name: grove, sshAlias: `alias-${grove}` }),
    );
  const sshBin = join(root, 'ssh');
  await fs.writeFile(
    sshBin,
    [
      '#!/usr/bin/env bash',
      'while [ "$1" = "-o" ]; do shift 2; done',
      'alias="$1"; shift',
      `export PHONE_SPOOL_DIR='${join(root, 'spool')}'-"$alias"`,
      'exec bash -c "$1"',
      '',
    ].join('\n'),
  );
  await fs.chmod(sshBin, 0o755);

  const logs: string[] = [];
  const sdkGrove = genSdkPhoneGrove({ sshBin, forestDir });
  const context: PhoneExchangeContext = {
    gitRoot: join(root, 'git'),
    forestDir,
    spoolDir: join(root, 'spool-laptop'),
    groveSelf: LAPTOP,
    sdkClone: {
      getAllClones: async () => [],
      say: async () => ({ exitCode: 0, stdout: '{}', stderr: '' }),
    },
    sdkGrove: {
      call: async () => ({ outcome: 'SET' }),
    },
    sdkTether: { open: sdkGrove.tether },
    sdkGroveList,
    sdkTreeDaemon: { gen: async () => ({}) },
    log: (line) => logs.push(line),
  };
  return { forestDir, exchangeDir: join(root, 'exchange'), context, logs };
};

describe('runPhoneExchange', () => {
  given('[case1] a laptop with a forest of two groves (i012)', () => {
    when(
      '[t0] the exchange starts, grove B is pruned and a reconcile is sent, then it stops',
      () => {
        const result = useThen(
          'the tethers follow, then all close',
          async () => {
            const scene = await genScene({ slug: 'phone-exchange-c1' });
            const fire = genSignals();
            const run = runPhoneExchange(
              {
                exchangeDir: scene.exchangeDir,
                pid: process.pid,
                spans: SPANS,
                signals: fire.signals,
              },
              scene.context,
            );
            await waitUntil(() =>
              scene.logs.includes('reconcile: 2 tethers; opened 2, closed 0'),
            );
            const lockLive = await daoPhoneExchange.getOne({
              exchangeDir: scene.exchangeDir,
            });

            // a second exchange beside the live one exits at once
            const second = await runPhoneExchange(
              {
                exchangeDir: scene.exchangeDir,
                pid: process.pid,
                spans: SPANS,
                signals: genSignals().signals,
              },
              scene.context,
            );

            // the supervisor prunes grove B, then `phone.daemon set` sends the reconcile
            await fs.rm(join(scene.forestDir, 'groves', `${GROVE_B}.json`));
            fire.fireReconcile();
            await waitUntil(() =>
              scene.logs.includes('reconcile: 1 tether; opened 0, closed 1'),
            );
            fire.fireStop();
            const outcome = await run;
            return {
              outcome,
              second,
              lockLive,
              lockAfter: await daoPhoneExchange.getOne({
                exchangeDir: scene.exchangeDir,
              }),
              logs: scene.logs,
            };
          },
        );

        then('the exchange claims the lock with its pid', () => {
          expect(result.lockLive).toMatchObject({
            pid: process.pid,
            status: 'LIVE',
          });
        });

        then('a second exchange beside it exits, and names the first', () => {
          expect(result.second).toEqual({ outcome: 'ALREADY' });
          expect(result.logs).toContain(
            `an exchange already runs (pid ${process.pid}); to reconcile it: rhx phone.daemon set`,
          );
        });

        then("the reconcile signal closes the pruned grove's tether", () => {
          expect(result.logs).toContain(`${GROVE_B}: tether closed`);
        });

        then('on stop every tether closes and the lock is freed', () => {
          expect(result.outcome).toEqual({ outcome: 'RAN' });
          expect(result.logs).toContain(`${GROVE_A}: tether closed`);
          expect(result.lockAfter).toBeNull();
          expect(result.logs).toContain(`exchange down (pid ${process.pid})`);
        });
      },
    );
  });

  given('[case2] an exchange that has stopped (i012)', () => {
    when('[t0] a reconcile signal lands after the stop', () => {
      const result = useThen('no tether opens', async () => {
        const scene = await genScene({ slug: 'phone-exchange-c2' });
        const fire = genSignals();
        const run = runPhoneExchange(
          {
            exchangeDir: scene.exchangeDir,
            pid: process.pid,
            spans: SPANS,
            signals: fire.signals,
          },
          scene.context,
        );
        await waitUntil(() =>
          scene.logs.includes('reconcile: 2 tethers; opened 2, closed 0'),
        );
        fire.fireStop();
        await run;

        // the handler stays registered until the cli drops it, so a late signal still fires
        fire.fireReconcile();
        await new Promise((done) => setTimeout(done, 1_000));
        return { logs: scene.logs };
      });

      then('the exchange says down last, and opens no tether after', () => {
        const linesAfterDown = result.logs.slice(
          result.logs.indexOf(`exchange down (pid ${process.pid})`) + 1,
        );
        expect(linesAfterDown).toEqual([]);
      });
    });
  });
});
