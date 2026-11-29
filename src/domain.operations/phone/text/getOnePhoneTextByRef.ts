import {
  daoPhoneMailbox,
  type PhoneMailboxEntry,
} from '@src/access/daos/daoPhoneMailbox';
import type { PhoneSelf } from '@src/domain.objects/phone/PhoneSelf';

import { getOnePhoneTextOfThreadByRef } from './getOnePhoneTextOfThreadByRef';

/**
 * .what = finds the one text a reference names in this clone's mailbox, or refuses loud
 * .why = a reference is an 8-char alias or a full uuid; an alias that matches two texts is
 *        refused with both listed, never guessed, and a reference that names no text fails fast
 */
export const getOnePhoneTextByRef = async (input: {
  raw: string;
  self: PhoneSelf;
}): Promise<PhoneMailboxEntry> => {
  // a record this clone can not read is not the one named; it never blocks a read of the rest
  const { entries } = await daoPhoneMailbox.getAllReadable({
    treeDir: input.self.treeDir,
    clone: input.self.address.clone,
  });
  return getOnePhoneTextOfThreadByRef({ raw: input.raw, entries });
};
