import type { PhoneSeatQueued } from './getOnePhoneSeatQueued';

/**
 * .what = whether aught may wait on a seat: a QUEUED `in` text, or an `in` record that does not parse
 * .why = a seat with neither has naught to name at a stop, so a tree-wide count skips it
 */
export const isPhoneSeatQueuedAny = (input: {
  seat: Pick<PhoneSeatQueued, 'entries' | 'unreadable'>;
}): boolean => input.seat.entries.length + input.seat.unreadable.length > 0;
