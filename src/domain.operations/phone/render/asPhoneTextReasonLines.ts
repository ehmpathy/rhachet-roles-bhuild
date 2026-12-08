import type { PhoneTextRecord } from '@src/domain.objects/phone/PhoneTextRecord';

import { asPhoneTextStallReasonParts } from './asPhoneTextStallReasonParts';

/**
 * .what = a text's reason as a head line and the child lines under it: a stall reason splits
 *         into its bound, then its suspect, check, and cure; any other reason is one head line;
 *         no reason is no line
 * .why = every view of a text renders its reason the same way, so `phone.text get` and the notice
 *        can never drift on how a stall reason is laid out
 */
export const asPhoneTextReasonLines = (input: {
  record: Pick<PhoneTextRecord, 'reason' | 'stalled'>;
}): { head: string | null; parts: string[] } => {
  const { reason, stalled } = input.record;
  if (reason === null) return { head: null, parts: [] };
  if (!stalled) return { head: reason, parts: [] };
  const [head, ...parts] = asPhoneTextStallReasonParts({ reason });
  return { head: head ?? null, parts };
};
