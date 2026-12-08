import {
  addDuration,
  type IsoTimeStamp,
  toMillisecondsSinceEpoch,
} from 'iso-time';

import { PHONE_TEXT_STALL_BOUND } from '@src/domain.objects/phone/PhoneTextStallBound';

/**
 * .what = has a text been withheld since this instant for longer than the stall bound, as of now
 * .why = the bound decides when a withheld wait becomes a stall the sender must be told of
 * .note = pure: the caller passes the instant to judge against, so a test pins it
 */
export const isPhoneTextPastStallBound = (input: {
  since: IsoTimeStamp;
  now: IsoTimeStamp;
}): boolean =>
  toMillisecondsSinceEpoch(addDuration(input.since, PHONE_TEXT_STALL_BOUND)) <=
  toMillisecondsSinceEpoch(input.now);
