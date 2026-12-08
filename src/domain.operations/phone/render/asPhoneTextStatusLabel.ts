import type { PhoneTextRecord } from '@src/domain.objects/phone/PhoneTextRecord';

/**
 * .what = the status a reader is shown for one text: STALLED for a QUEUED text marked stalled,
 *         else its status
 * .why = a stalled text is still QUEUED to every gate (the daemon retries it, `del` may withdraw
 *        it), yet a reader must see at a glance that it may never land on its own
 */
export const asPhoneTextStatusLabel = (input: {
  record: Pick<PhoneTextRecord, 'status' | 'stalled'>;
}): string =>
  input.record.status === 'QUEUED' && input.record.stalled
    ? 'STALLED'
    : input.record.status;
