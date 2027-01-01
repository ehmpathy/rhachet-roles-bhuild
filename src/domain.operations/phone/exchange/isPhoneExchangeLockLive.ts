import type { PhoneExchangeLock } from '@src/access/daos/daoPhoneExchange';

/**
 * .what = whether an exchange lock names a live process this laptop may signal
 * .why = a lock may be absent, stale, or name no pid; only a live one with a pid is an exchange
 *        that runs, and both the reconcile signal and the start wait ask the same question
 */
export const isPhoneExchangeLockLive = (input: {
  lock: PhoneExchangeLock | null;
}): input is { lock: PhoneExchangeLock & { status: 'LIVE'; pid: number } } =>
  input.lock?.status === 'LIVE' && input.lock.pid !== null;
