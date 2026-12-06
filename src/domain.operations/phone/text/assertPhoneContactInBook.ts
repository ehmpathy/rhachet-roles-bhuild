import type { PhoneAddressOfAdapter } from '@src/domain.objects/phone/PhoneAddressOfAdapter';
import { asPhoneContactsSetCommand } from '@src/domain.operations/phone/contacts/asPhoneContactsSetCommand';

import { genPhoneRefusal } from '../render/genPhoneRefusal';

/**
 * .what = throws the refusal of a human address that is not in the seat's contact book
 * .why = only a human grants a seat a human contact, so a send to one that was never granted stops
 *        here, and the refusal names the command a human runs
 * .note = the answer comes from `isPhoneContactInBook`, the one reader the inbound router asks too
 */
export const assertPhoneContactInBook = (input: {
  isInBook: boolean;
  address: PhoneAddressOfAdapter;
  self: string;
  clone: string;
}): void => {
  if (input.isInBook) return;
  throw genPhoneRefusal({
    // a member and a channel are both contacts, so the vibe names neither
    vibe: "bummer, that contact is not in this seat's book",
    headline: `${input.address.canonical} is not a contact`,
    nodes: [
      { text: `you: ${input.self}` },
      {
        text: 'a human adds it, from his own terminal in this tree',
        children: [
          {
            text: asPhoneContactsSetCommand({
              address: input.address.canonical,
              forClone: input.clone,
            }),
          },
        ],
      },
      {
        text: 'else, hand the topic to a peer to raise; who you may text: rhx phone.contacts get',
      },
    ],
  });
};
