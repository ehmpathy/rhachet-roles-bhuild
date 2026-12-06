import type { PhoneReceiversLive } from './genPhoneReceiversLive';

/**
 * .what = is this receiver still in the rest its last fault set
 * .why = a receiver that faulted waits out its backoff before the host starts it again; one with no
 *        rest on record never faulted, so it is not at rest
 */
export const isPhoneReceiverAtRest = (input: {
  rests: PhoneReceiversLive['rests'];
  key: string;
  nowMs: number;
}): boolean => (input.rests[input.key]?.untilMs ?? 0) > input.nowMs;
