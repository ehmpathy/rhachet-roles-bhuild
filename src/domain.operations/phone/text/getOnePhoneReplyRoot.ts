import {
  daoPhoneMailbox,
  type PhoneMailboxEntry,
} from '@src/access/daos/daoPhoneMailbox';
import type { PhoneSelf } from '@src/domain.objects/phone/PhoneSelf';

import { asPhoneReplyRoot } from './asPhoneReplyRoot';

/**
 * .what = the text a reply to an outside app threads under, read from the seat's own mailbox; null
 *         for a fresh text
 * .why = a seat may answer the human's own line, or its own earlier reply; both sit inside a thread
 *        whose first post is an `out` copy in this same mailbox, and the reply must join that thread
 */
export const getOnePhoneReplyRoot = async (input: {
  re: PhoneMailboxEntry | null;
  address: string;
  self: PhoneSelf;
}): Promise<PhoneMailboxEntry | null> => {
  if (!input.re) return null;
  const { entries } = await daoPhoneMailbox.getAllReadable({
    treeDir: input.self.treeDir,
    clone: input.self.address.clone,
  });
  return asPhoneReplyRoot({
    re: input.re,
    entries,
    address: input.address,
  });
};
