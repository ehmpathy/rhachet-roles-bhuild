import type { PhoneTextRecord } from '@src/domain.objects/phone/PhoneTextRecord';

import { isPhoneTextReasonBehind } from './isPhoneTextReasonBehind';

/**
 * .what = is this text stalled on its own withheld say, rather than marked behind a stalled head
 * .why = a text stalled as a head stays stalled while its say is still withheld, even if its clock
 *        is lost; a text marked behind a head has no say of its own yet, so when it becomes the head
 *        its clock starts fresh and it must earn its own stall
 */
export const isPhoneTextStalledAsHead = (input: {
  record: Pick<PhoneTextRecord, 'stalled' | 'reason'>;
}): boolean =>
  input.record.stalled &&
  !isPhoneTextReasonBehind({ reason: input.record.reason });
