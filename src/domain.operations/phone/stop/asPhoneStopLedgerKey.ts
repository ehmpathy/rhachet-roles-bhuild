import type { PhoneStopUnsaidWhy } from './asPhoneStopUnsaidWhy';

/**
 * .what = the reason a text was named unsaid at a stop: the why's kind, or `none` for a seat with
 *         no why
 * .why = a closed set, so a misspelled reason fails the compile, never a ledger match
 */
export type PhoneStopLedgerReason = PhoneStopUnsaidWhy['kind'] | 'none';

/**
 * .what = the key the stop ledger records for one item it named: `<uuid>:<reason>` for a text,
 *         `<path>:unreadable` for a record that does not parse
 * .why = one home for the key form, so the item a stop names and the item it later checks as
 *        already named are keyed the same way, always
 * .note = a text is keyed with its reason, so a new reason for the same text still speaks; an
 *         unreadable record has one reason, so its path alone keys it
 */
export const asPhoneStopLedgerKey = (
  input:
    | { text: { uuid: string }; reason: PhoneStopLedgerReason }
    | { unreadable: { path: string } },
): string => {
  if ('unreadable' in input) return `${input.unreadable.path}:unreadable`;
  return `${input.text.uuid}:${input.reason}`;
};
