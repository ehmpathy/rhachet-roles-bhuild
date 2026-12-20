import { spawn } from 'child_process';
import { genTempDir, given, then, useThen, when } from 'test-fns';

import { daoPhoneExchange } from '@src/access/daos/daoPhoneExchange';
import { isPidAlive } from '@src/infra/process/isPidAlive';

import { delPhoneExchange } from './delPhoneExchange';

/**
 * .what = a pid no live process owns
 */
const PID_GONE = 2_147_483_000;

describe('delPhoneExchange', () => {
  given('[case1] a laptop with no exchange', () => {
    when('[t0] the exchange is stopped', () => {
      const result = useThen('naught is done', async () => {
        const exchangeDir = genTempDir({ slug: 'phone-exchange-del-c1' });
        return { stopped: await delPhoneExchange({ exchangeDir }) };
      });

      then('the outcome is ABSENT', () => {
        expect(result.stopped).toEqual({ lockBefore: null, outcome: 'ABSENT' });
      });
    });
  });

  given('[case2] a lock a crashed exchange left behind', () => {
    when('[t0] the exchange is stopped', () => {
      const result = useThen('the stale lock is released', async () => {
        const exchangeDir = genTempDir({ slug: 'phone-exchange-del-c2' });
        await daoPhoneExchange.gen({ exchangeDir, pid: PID_GONE });
        const stopped = await delPhoneExchange({ exchangeDir });
        return {
          stopped,
          after: await daoPhoneExchange.getOne({ exchangeDir }),
        };
      });

      then('the outcome is STOPPED, and no lock remains', () => {
        expect(result.stopped.outcome).toEqual('STOPPED');
        expect(result.stopped.lockBefore?.status).toEqual('STALE');
        expect(result.after).toBeNull();
      });
    });
  });

  given('[case3] a live exchange', () => {
    when('[t0] the exchange is stopped', () => {
      const result = useThen('it is signalled, and exits', async () => {
        const exchangeDir = genTempDir({ slug: 'phone-exchange-del-c3' });
        const child = spawn('sleep', ['30'], { stdio: 'ignore' });
        await new Promise((done) => child.once('spawn', done));
        await daoPhoneExchange.gen({ exchangeDir, pid: child.pid! });
        const stopped = await delPhoneExchange({ exchangeDir });
        return {
          stopped,
          isAlive: isPidAlive({ pid: child.pid! }),
          after: await daoPhoneExchange.getOne({ exchangeDir }),
        };
      });

      then(
        'the outcome is STOPPED; the process is gone, and so is its lock',
        () => {
          expect(result.stopped.outcome).toEqual('STOPPED');
          expect(result.stopped.lockBefore?.status).toEqual('LIVE');
          expect(result.isAlive).toEqual(false);
          expect(result.after).toBeNull();
        },
      );
    });
  });
});
