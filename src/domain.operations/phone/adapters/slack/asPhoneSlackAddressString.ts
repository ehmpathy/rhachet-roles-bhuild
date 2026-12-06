import { asPhoneAuthReachOfRoot } from '@src/domain.operations/phone/auth/asPhoneAuthReachOfRoot';

import type { PhoneSlackAddress } from './PhoneSlackAddress';

/**
 * .what = the canonical string of a slack address
 * .why = one form for every place a slack address is stored, compared, or printed
 */
export const asPhoneSlackAddressString = (input: {
  address: PhoneSlackAddress;
}): string =>
  `${asPhoneAuthReachOfRoot({ adapter: 'slack', root: input.address.workspace })}/${input.address.kind}=${input.address.name}`;
