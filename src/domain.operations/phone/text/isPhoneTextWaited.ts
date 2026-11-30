import type { PhoneTextRecord } from '@src/domain.objects/phone/PhoneTextRecord';

/**
 * .what = whether the daemon has waited this text: it is QUEUED and carries a reason
 * .why = the daemon writes a reason on each text it tries and can not say (a withhold, or a fault
 *        it will retry); a QUEUED text with no reason has not been tried yet. one named predicate,
 *        so the render reads the same fact the daemon writes
 */
export const isPhoneTextWaited = (input: {
  record: PhoneTextRecord;
}): boolean => input.record.status === 'QUEUED' && !!input.record.reason;
