import type { PhoneTextRecord } from '@src/domain.objects/phone/PhoneTextRecord';

import { asPhoneTextStallReasonShort } from './asPhoneTextStallReasonShort';

/**
 * .what = the daemon log line for a QUEUED text whose wait changed
 * .why = the daemon logs one line per change; a stall logs its bound and suspect alone, since the
 *        full reason is in the record
 */
export const asPhoneTextWaitLogLine = (input: {
  record: Pick<PhoneTextRecord, 'uuid' | 'to'>;
  stalled: boolean;
  reason: string | null;
}): string => {
  const head = `text ${input.record.uuid} → ${input.record.to}`;
  if (input.stalled)
    return `${head}: STALLED ${asPhoneTextStallReasonShort({ reason: input.reason ?? '' })}`;
  if (input.reason === null) return `${head}: QUEUED`;
  return `${head}: QUEUED ${input.reason}`;
};
