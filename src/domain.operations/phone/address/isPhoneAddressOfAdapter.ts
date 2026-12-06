import { PHONE_GROVE_KEYS } from './PHONE_GROVE_KEYS';

/**
 * .what = whether a stored address points into an outside app (slack), not at a grove seat
 * .why = a stored record's `to` is canonical, so its first key alone names its adapter; the
 *        withdraw and the stray sweep must tell an adapter text from a clone text without a cast
 */
export const isPhoneAddressOfAdapter = (input: { raw: string }): boolean => {
  if (!input.raw.startsWith('phone://')) return false;
  const [segmentFirst] = input.raw.slice('phone://'.length).split('/');
  const keyFirst = segmentFirst?.split('=')[0] ?? '';
  return keyFirst !== '' && !PHONE_GROVE_KEYS.includes(keyFirst);
};
