import type { PhoneTextRecord } from '@src/domain.objects/phone/PhoneTextRecord';

import { asPhoneReasonSpooled } from './asPhoneReasonSpooled';

/**
 * .what = the grove a sent text is spooled for, or null when it is not spooled
 * .why = a text spooled for a laptop stays QUEUED on the sender's grove until that laptop takes it;
 *        the sender's thread names how long ago that laptop last reached here, so it must know
 *        which texts are spooled, and for which grove
 * .note = a stored `to` is always the full address, so the grove is read from it; the reason must
 *         then be exactly the one `asPhoneReasonSpooled` writes for that grove
 */
export const asPhoneTextSpoolGrove = (input: {
  record: Pick<PhoneTextRecord, 'way' | 'status' | 'reason' | 'to'>;
}): string | null => {
  const { record } = input;
  if (record.way !== 'out' || record.status !== 'QUEUED') return null;
  const grove = /^phone:\/\/grove=([^/]+)\//.exec(record.to)?.[1] ?? null;
  if (grove === null) return null;
  if (record.reason !== asPhoneReasonSpooled({ grove })) return null;
  return grove;
};
