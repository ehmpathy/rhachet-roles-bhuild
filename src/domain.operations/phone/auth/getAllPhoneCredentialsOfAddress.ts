import type { PhoneAddressOfAdapter } from '@src/domain.objects/phone/PhoneAddressOfAdapter';
import type { PhoneCredential } from '@src/domain.objects/phone/PhoneCredential';

import type { PhoneAdapter } from '../adapters/PhoneAdapter';
import type { PhoneContext } from '../PhoneContext';
import { asPhoneAuthReachOfRoot } from './asPhoneAuthReachOfRoot';
import { asPhoneCredentialsOfKeys } from './asPhoneCredentialsOfKeys';
import { getAllPhoneAuthKeysOfReach } from './getAllPhoneAuthKeysOfReach';

/**
 * .what = each key one address needs, read once: the root's auth keys, the contact's keys, and the
 *         credentials of those found
 * .why = the send and the grant need the same keys at the same reaches, so one assembler reads
 *        them; a key the grant set is found by the send by construction. each caller decides what
 *        an absent key means: the send refuses at once, the grant prompts for it
 *
 * .note = the secrets go back to the one caller that posts with them, and are never logged
 */
export const getAllPhoneCredentialsOfAddress = async (
  input: { adapter: PhoneAdapter; address: PhoneAddressOfAdapter },
  context: Pick<PhoneContext, 'keyrackGet' | 'shx'> & {
    log?: (line: string) => void;
  },
): Promise<{
  keysOfAuth: Awaited<ReturnType<typeof getAllPhoneAuthKeysOfReach>>;
  keysOfContact: Awaited<ReturnType<typeof getAllPhoneAuthKeysOfReach>>;
  credentials: PhoneCredential[];
}> => {
  const reachOfRoot = asPhoneAuthReachOfRoot({
    adapter: input.adapter.name,
    root: input.address.root,
  });
  const keysOfAuth = await getAllPhoneAuthKeysOfReach(
    {
      // a `listen` key is the receiver's: its absence never blocks a send or a grant
      keys: input.adapter.auth
        .keys({ reach: reachOfRoot })
        .filter((one) => one.role !== 'listen'),
      reach: reachOfRoot,
    },
    context,
  );
  const keysOfContact = await getAllPhoneAuthKeysOfReach(
    {
      keys: input.adapter.contact?.keys({ address: input.address }) ?? [],
      reach: input.address.canonical,
    },
    context,
  );
  return {
    keysOfAuth,
    keysOfContact,
    credentials: asPhoneCredentialsOfKeys({
      keys: [...keysOfAuth, ...keysOfContact],
    }),
  };
};
