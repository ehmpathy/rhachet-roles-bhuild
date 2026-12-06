import type { PhoneAddressOfAdapter } from '@src/domain.objects/phone/PhoneAddressOfAdapter';

import { asPhoneAddressParts } from '../../address/asPhoneAddressParts';
import { asPhoneSlackAddress } from './asPhoneSlackAddress';
import type { PhoneSlackAddress } from './PhoneSlackAddress';

/**
 * .what = the slack address an adapter address stands for
 * .why = the core hands the adapter its own address back; the adapter reads its parts from the
 *        canonical string with the core's own parse, so there is one parse
 */
export const asPhoneSlackAddressFromAdapter = (input: {
  address: PhoneAddressOfAdapter;
}): PhoneSlackAddress => {
  const [first, ...rest] = asPhoneAddressParts({
    raw: input.address.canonical,
  });
  return asPhoneSlackAddress({
    raw: input.address.canonical,
    root: first?.value ?? '',
    rest,
  });
};
