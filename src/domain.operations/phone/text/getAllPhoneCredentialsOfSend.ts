import type { PhoneAddressOfAdapter } from '@src/domain.objects/phone/PhoneAddressOfAdapter';
import type { PhoneCredential } from '@src/domain.objects/phone/PhoneCredential';
import { asPhoneAuthGenCommand } from '@src/domain.operations/phone/auth/asPhoneAuthGenCommand';
import { asPhoneContactsSetCommand } from '@src/domain.operations/phone/contacts/asPhoneContactsSetCommand';

import type { PhoneAdapter } from '../adapters/PhoneAdapter';
import { asPhoneAuthReachOfRoot } from '../auth/asPhoneAuthReachOfRoot';
import { asPhoneKeysOfContactFound } from '../auth/asPhoneKeysOfContactFound';
import { getAllPhoneCredentialsOfAddress } from '../auth/getAllPhoneCredentialsOfAddress';
import type { PhoneContext } from '../PhoneContext';
import { genPhoneRefusal } from '../render/genPhoneRefusal';

/**
 * .what = the credentials of a send, each key read once; throws the refusal of the first absent
 *         key, with the command that sets it
 * .why = a send that is doomed for want of a key must fail before its copy is written, and name
 *        the one command a human runs. the values it reads are the ones the post uses, so the
 *        keyrack is read once per send, never a second time inside the post
 */
export const getAllPhoneCredentialsOfSend = async (
  input: {
    adapter: PhoneAdapter;
    address: PhoneAddressOfAdapter;
    clone: string;
  },
  context: Pick<PhoneContext, 'keyrackGet' | 'shx'> & {
    log?: (line: string) => void;
  },
): Promise<{
  credentials: PhoneCredential[];
  keysOfContact: { key: string; reach: string; vault: string }[];
}> => {
  const { keysOfAuth, keysOfContact, credentials } =
    await getAllPhoneCredentialsOfAddress(input, context);
  const absentOfAuth = keysOfAuth.find((one) => !one.found);
  if (absentOfAuth)
    throw genPhoneRefusal({
      vibe: 'bummer, this seat has no key for that place',
      headline: `${input.address.canonical} is a contact, but ${input.adapter.name} has no credentials for ${input.address.root}`,
      nodes: [
        {
          text: `${absentOfAuth.key}: absent, at its reach and under its scoped name`,
        },
        {
          text: `a human runs: ${asPhoneAuthGenCommand({
            reach: asPhoneAuthReachOfRoot({
              adapter: input.adapter.name,
              root: input.address.root,
            }),
            vault: null,
          })}`,
        },
      ],
    });
  const absentOfContact = keysOfContact.find((one) => !one.found);
  if (absentOfContact)
    throw genPhoneRefusal({
      vibe: 'bummer, that contact is not set up yet',
      headline: `${input.address.canonical} is a contact, but the keyrack lacks ${absentOfContact.label}`,
      nodes: [
        {
          text: `${absentOfContact.key}: absent, at its reach and under its scoped name`,
        },
        {
          text: `a human runs, from his own terminal in this tree, which asks for the id again: ${asPhoneContactsSetCommand({ address: input.address.canonical, forClone: input.clone })}`,
        },
      ],
    });
  // the contact's keys ride back with the vault each sits on, so a send refused for a wrong id can
  // clear them without a second read of the keyrack
  return {
    credentials,
    keysOfContact: asPhoneKeysOfContactFound({ keys: keysOfContact }),
  };
};
