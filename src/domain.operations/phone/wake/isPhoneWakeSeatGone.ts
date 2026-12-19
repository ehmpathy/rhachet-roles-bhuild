import type { PhoneTreeClone } from '@src/domain.objects/phone/PhoneTreeClone';

/**
 * .what = is a roster seat's pane gone, so no wake can be said into it
 * .why = a DEAD seat cannot be rung; it reads the board at its next start through its onBoot hook
 * .note = a seat absent from the roster is the caller's own `!seat` check, which also narrows the
 *         seat's type for the reads that follow; this transformer names only the DEAD case
 */
export const isPhoneWakeSeatGone = (input: {
  seat: Pick<PhoneTreeClone, 'reachState'>;
}): boolean => input.seat.reachState === 'DEAD';
