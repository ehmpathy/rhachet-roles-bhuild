import { type IsoDuration, toMilliseconds } from 'iso-time';

/**
 * .what = has a tree sat quiet longer than the idle span, so the daemon may drop it
 * .why = a tree drops out of the grove daemon once it has had no QUEUED text for the idle span
 *
 * .note = isQuiet is null when the inbox could not be read; such a tree counts as quiet, never as
 *         busy, so a broken tree drops out once its span passes and keeps no daemon up for good
 */
export const isPhoneTreeQuietPastIdle = (input: {
  isQuiet: boolean | null;
  busyAtMs: number;
  nowMs: number;
  idleExit: IsoDuration;
}): boolean =>
  input.isQuiet !== false &&
  input.nowMs - input.busyAtMs >= toMilliseconds(input.idleExit);
