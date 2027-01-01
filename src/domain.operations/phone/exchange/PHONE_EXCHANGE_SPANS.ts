import type { PhoneTetherSpans } from './runPhoneTether';

/**
 * .what = the exchange's tether spans
 * .why = a heartbeat each 30s tells each side the other lives (i010); a scan each second keeps a
 *        text's wait short at a local `stat` per tree dir; a redial backs off from 1s to 60s; three
 *        silent heartbeats close a tether to redial it, past ssh's own keepalive
 * .note = one home, so the thread's quiet bound (two missed heartbeats) follows any retune
 */
export const PHONE_EXCHANGE_SPANS: PhoneTetherSpans = {
  heartbeatMs: 30_000,
  scanMs: 1_000,
  redialMinMs: 1_000,
  redialMaxMs: 60_000,
  quietBeats: 3,
};
