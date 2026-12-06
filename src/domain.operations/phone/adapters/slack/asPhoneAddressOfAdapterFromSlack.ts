import { PhoneAddressOfAdapter } from '@src/domain.objects/phone/PhoneAddressOfAdapter';

import { asPhoneSlackAddressString } from './asPhoneSlackAddressString';
import type { PhoneSlackAddress } from './PhoneSlackAddress';

/**
 * .what = a slack address as the core carries it
 * .why = the core knows no slack shape; it carries the adapter name, the root, and the canonical
 */
export const asPhoneAddressOfAdapterFromSlack = (input: {
  address: PhoneSlackAddress;
}): PhoneAddressOfAdapter =>
  new PhoneAddressOfAdapter({
    adapter: 'slack',
    root: input.address.workspace,
    canonical: asPhoneSlackAddressString(input),
  });
