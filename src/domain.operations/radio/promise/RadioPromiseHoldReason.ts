/**
 * .what = the one reason the promise gate holds a record on: its repo is public, and the record
 *         carries text with no promise
 * .why = the record stores this machine code; every surface that reads a reason tells a record
 *        that awaits a vouch apart from one that met a fault by this exact code
 */
export const RADIO_PROMISE_HOLD_REASON = 'public-repo:unpromised';

export type RadioPromiseHoldReason = typeof RADIO_PROMISE_HOLD_REASON;
