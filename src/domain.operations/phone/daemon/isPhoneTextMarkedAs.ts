import type { PhoneTextRecord } from '@src/domain.objects/phone/PhoneTextRecord';

/**
 * .what = does a text already carry this stall mark
 * .why = a text that carries its mark is neither claimed nor rewritten this tick
 * .note = a cleared mark ignores the reason: a text behind a head that is not stalled keeps
 *         whatever reason it waits with, as it always has
 */
export const isPhoneTextMarkedAs = (input: {
  record: Pick<PhoneTextRecord, 'stalled' | 'reason'>;
  mark: { stalled: boolean; reason: string | null };
}): boolean => {
  if (input.record.stalled !== input.mark.stalled) return false;
  if (!input.mark.stalled) return true;
  return input.record.reason === input.mark.reason;
};
