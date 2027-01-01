import type { PhoneExchangeTethers } from './setPhoneExchangeTethers';

/**
 * .what = closes the tethers of the named groves, waits for each to end, and drops it from the keep
 * .why = the reconcile closes a pruned grove's tether and the stop closes all of them; one close
 *        path means both wait the same way, so no tether outlives the call that closed it
 * .note = idempotent: a grove with no open tether is skipped
 * .note = deliberate mutation: `tethers` is the exchange's one keep of its open tethers
 */
export const delAllPhoneExchangeTethers = async (input: {
  tethers: PhoneExchangeTethers;
  groves: string[];
}): Promise<void> => {
  const closes = input.groves.flatMap((grove) => {
    const tether = input.tethers[grove];
    if (!tether) return [];
    tether.control.isStopped = true;
    return [tether.run.then(() => grove)];
  });
  const closed = await Promise.all(closes);
  for (const grove of closed) delete input.tethers[grove];
};
