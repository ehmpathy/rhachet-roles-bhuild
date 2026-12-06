import { PHONE_ADAPTER_SENDS_CAP } from './PHONE_ADAPTER_SENDS_CAP';

/**
 * .what = the seconds until the oldest send in the window ages out
 * .why = the cap refusal names a wait the seat can trust; it rounds up, and never says 0 s
 */
export const asPhoneSecondsUntilFree = (input: {
  sends: { atMs: number }[];
  nowMs: number;
}): number => {
  const oldest = Math.min(...input.sends.map((send) => send.atMs));
  return Math.max(
    1,
    Math.ceil((oldest + PHONE_ADAPTER_SENDS_CAP.withinMs - input.nowMs) / 1000),
  );
};
