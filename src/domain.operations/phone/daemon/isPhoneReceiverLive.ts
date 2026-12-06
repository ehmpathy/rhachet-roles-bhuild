import type { PhoneReceiverOne } from './genPhoneReceiversLive';

/**
 * .what = is this receiver started and not yet ended
 * .why = only a live receiver owns an open socket to stop; an ended one or an absent slot owns none
 */
export const isPhoneReceiverLive = (input: {
  live: PhoneReceiverOne | undefined;
}): input is { live: PhoneReceiverOne } =>
  input.live !== undefined && !input.live.isEnded;
