import { type IsoDurationShape, toMilliseconds } from 'iso-time';

/**
 * .what = the age past which a queued record this worktree can move blocks the stop
 * .why = one source for the bound: the stop reminder judges by it, and the cli help names it
 */
export const RADIO_HELD_BOUND: IsoDurationShape = { minutes: 30 };

/**
 * .what = the bound as a human reads it, derived from RADIO_HELD_BOUND so no surface restates it
 * .note = whole minutes with an `m`, the same form as each record's age (`held 40m`), so the two
 *         read side by side
 */
export const RADIO_HELD_BOUND_TEXT = `${toMilliseconds(RADIO_HELD_BOUND) / 60_000}m`;
