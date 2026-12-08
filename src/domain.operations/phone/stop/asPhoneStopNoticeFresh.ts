import type { PhoneSeatQueued } from '../text/getOnePhoneSeatQueued';
import { isPhoneSeatQueuedAny } from '../text/isPhoneSeatQueuedAny';
import {
  asPhoneStopLedgerKey,
  type PhoneStopLedgerReason,
} from './asPhoneStopLedgerKey';

/**
 * .what = the unsaid items a stop has not yet named this session
 * .why = a why-not can not be cured from inside the turn it interrupts; named once per (text,
 *        reason) per session, it never traps a seat, and a new text or a new reason still speaks
 * .note = a stop claude already blocked once (`stop_hook_active`) names no why-not at all
 * .note = the keys these items add to the ledger are `asPhoneStopLedgerKeys`
 */
export const asPhoneStopNoticeFresh = <
  TSeat extends Pick<PhoneSeatQueued, 'entries' | 'unreadable'>,
>(input: {
  seats: TSeat[];
  unreadable: { path: string; reason: string }[];
  reason: PhoneStopLedgerReason;
  named: string[];
  isStopAgain: boolean;
}): {
  seats: TSeat[];
  unreadable: { path: string; reason: string }[];
} => {
  if (input.isStopAgain) return { seats: [], unreadable: [] };
  const named = new Set(input.named);
  const isFreshText = (entry: { record: { uuid: string } }): boolean =>
    !named.has(
      asPhoneStopLedgerKey({ text: entry.record, reason: input.reason }),
    );
  const isFreshUnreadable = (one: { path: string }): boolean =>
    !named.has(asPhoneStopLedgerKey({ unreadable: one }));
  const seats = input.seats
    .map((seat) => ({
      ...seat,
      entries: seat.entries.filter(isFreshText),
      unreadable: seat.unreadable.filter(isFreshUnreadable),
    }))
    .filter((seat) => isPhoneSeatQueuedAny({ seat }));
  return { seats, unreadable: input.unreadable.filter(isFreshUnreadable) };
};
