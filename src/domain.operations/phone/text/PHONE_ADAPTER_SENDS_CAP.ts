/**
 * .what = the most adapter texts one seat may send in one window, across every adapter
 * .why = a loop guard, never a quota: a seat stuck in a loop must not flood a human's dm (S17)
 */
export const PHONE_ADAPTER_SENDS_CAP = { count: 300, withinMs: 60_000 };
