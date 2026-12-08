import type { IsoDuration } from 'iso-time';

/**
 * .what = how long a text may be withheld, of any kind, before it is marked stalled
 * .why = a withheld say waits on a screen the peer can clear. one that has not cleared in ten
 *        minutes likely never will on its own (a stale host, a ghost no brain redraws, a modal on
 *        a seat with no tty), so the sender is told, with the cause and the cure
 *
 * .note = any withheld kind counts toward the bound, so a verdict that flaps between kinds does
 *         not restart the clock
 * .note = shaped in minutes alone, so the stall reason prints the same bound the clock checks
 * .note = the daemon checks it and the render prints it, so it lives apart from both
 */
export const PHONE_TEXT_STALL_BOUND: { minutes: number } = {
  minutes: 10,
} satisfies IsoDuration;
