import { MalfunctionError } from 'helpful-errors';

import type { PhoneAddress } from '@src/domain.objects/phone/PhoneAddress';

import { asPhoneAddressFromInput } from './asPhoneAddressFromInput';

/**
 * .what = casts an address read back from a mailbox record
 * .why = a record keeps only the full form (`local` and `@:` are cast before the write), so a
 *        record's address names its own tree and needs no caller tree to fill one
 * .note = a record value in any other form is a corrupt record, never a caller slip, so it
 *         fails as a malfunction
 */
export const asPhoneAddressFromRecord = (input: {
  raw: string;
  groveSelf: string;
}): PhoneAddress => {
  if (!input.raw.trim().startsWith('phone://'))
    throw new MalfunctionError(
      'a record phone address is not in its full form',
      {
        raw: input.raw,
        hint: 'a record keeps phone://grove=<grove>/tree=<tree>/clone=<clone>; read the record file for a hand edit',
      },
    );

  // the full form never reads the own tree, so none is supplied
  return asPhoneAddressFromInput({
    raw: input.raw,
    self: { grove: input.groveSelf, tree: '' },
  });
};
