import type { PhoneSeatQueued } from '../text/getOnePhoneSeatQueued';
import {
  asPhoneStopLedgerKey,
  type PhoneStopLedgerReason,
} from './asPhoneStopLedgerKey';

/**
 * .what = every ledger key a stop adds once it names these items
 * .why = what a stop names is what it must later know it named; the keys come from the same
 *        items the notice shows, so the two can not drift
 */
export const asPhoneStopLedgerKeys = (input: {
  seats: Pick<PhoneSeatQueued, 'entries' | 'unreadable'>[];
  unreadable: { path: string }[];
  reason: PhoneStopLedgerReason;
}): string[] => [
  ...input.seats.flatMap((seat) => [
    ...seat.entries.map((entry) =>
      asPhoneStopLedgerKey({ text: entry.record, reason: input.reason }),
    ),
    ...seat.unreadable.map((one) => asPhoneStopLedgerKey({ unreadable: one })),
  ]),
  ...input.unreadable.map((one) => asPhoneStopLedgerKey({ unreadable: one })),
];
