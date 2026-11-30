import type { PhoneTextRecord } from '@src/domain.objects/phone/PhoneTextRecord';

/**
 * .what = the key of one copy of a text in a thread: its way plus its uuid
 * .why = a text's `out` and `in` copies share a uuid, so the way picks the copy
 */
export const asPhoneTextKey = (input: { record: PhoneTextRecord }): string =>
  `${input.record.way} ${input.record.uuid}`;
