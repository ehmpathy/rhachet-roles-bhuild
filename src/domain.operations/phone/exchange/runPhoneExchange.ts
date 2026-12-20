import { daoPhoneExchange } from '@src/access/daos/daoPhoneExchange';

import type { PhoneExchangeContext } from './PhoneExchangeContext';
import type { PhoneTetherSpans } from './runPhoneTether';
import {
  type PhoneExchangeTethers,
  setPhoneExchangeTethers,
} from './setPhoneExchangeTethers';

/**
 * .what = the exchange: one per laptop, it keeps one tether to each grove in the forest
 * .why = a laptop takes no inbound port; the exchange dials out to every grove, so a crew on any
 *        grove reaches the director the moment it texts (i012)
 * .note = the reconcile runs on start and on each reconcile signal (SIGHUP, sent by
 *         `phone.daemon set`, F23), one at a time; no clock and no path watch
 * .note = a second exchange beside a live one exits at once and says so; the lock decides
 * .note = on stop: each tether closes, then the lock is released, so a restart finds it free
 */
export const runPhoneExchange = async (
  input: {
    exchangeDir: string;
    pid: number;
    spans: PhoneTetherSpans;
    signals: {
      onReconcile: (handler: () => void) => void;
      onStop: (handler: () => void) => void;
    };
  },
  context: PhoneExchangeContext,
): Promise<{ outcome: 'RAN' | 'ALREADY' }> => {
  // one exchange per laptop: the lock decides
  const isClaimed = await daoPhoneExchange.gen({
    exchangeDir: input.exchangeDir,
    pid: input.pid,
  });
  if (!isClaimed) {
    const lock = await daoPhoneExchange.getOne({
      exchangeDir: input.exchangeDir,
    });
    context.log(
      `an exchange already runs (pid ${lock?.pid ?? 'unknown'}); to reconcile it: rhx phone.daemon set`,
    );
    return { outcome: 'ALREADY' };
  }
  context.log(`exchange up (pid ${input.pid})`);

  // each reconcile waits for the one before it, so two signals never race on the tethers
  // .note = deliberate mutation: the tether keep and the reconcile chain are this process's own
  const tethers: PhoneExchangeTethers = {};
  const reconciler = { tail: new Promise<void>((done) => done()) };
  const reconcile = (): void => {
    reconciler.tail = reconciler.tail
      .then(() =>
        setPhoneExchangeTethers({ tethers, spans: input.spans }, context),
      )
      .then(
        () => undefined,
        (error: unknown) => context.log(`reconcile failed: ${String(error)}`),
      );
  };
  input.signals.onReconcile(reconcile);
  const stopped = new Promise<void>((done) => input.signals.onStop(done));

  // reconcile now, then on each signal, until told to stop
  reconcile();
  await stopped;
  await reconciler.tail;

  // close every tether, then free the lock
  for (const tether of Object.values(tethers)) tether.control.isStopped = true;
  await Promise.all(Array.from(Object.values(tethers), (tether) => tether.run));
  await daoPhoneExchange.del({
    exchangeDir: input.exchangeDir,
    pid: input.pid,
  });
  context.log(`exchange down (pid ${input.pid})`);
  return { outcome: 'RAN' };
};
