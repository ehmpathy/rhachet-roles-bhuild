import { asPhoneTargetOfAdapterFromInput } from '../address/asPhoneTargetOfAdapterFromInput';
import { asPhoneCredentialsOfKeys } from '../auth/asPhoneCredentialsOfKeys';
import { getAllPhoneAuthKeysOfReach } from '../auth/getAllPhoneAuthKeysOfReach';
import { isPhoneContactInBook } from '../contacts/isPhoneContactInBook';
import type { PhoneContext } from '../PhoneContext';

/**
 * .what = whether a seat may hear an inbound text: its contact is still granted, and its writer
 *         is that contact
 * .why = a seat hears only a human a human granted [i007]. the thread a reply names is a key the
 *        far end chose, so it proves neither who wrote the line nor that the grant still stands.
 *        this check is the one choke point every adapter's inbound passes, in the router
 *
 * .note = two checks, in order:
 *         - the book: the address the seat texted is still among its contacts, so a revoke ends
 *           replies at once. the send asks the same reader, so the two never disagree
 *         - the writer: the adapter judges whether the far end's writer is this contact, by the
 *           contact's own keys alone; the app's token is never read here
 * .note = the `why` names the check, never a secret or the writer's id
 */
export const getOnePhoneInboundAdmission = async (
  input: {
    seat: { treeDir: string; clone: string };
    to: string;
    writer: { exid: string };
  },
  context: Pick<PhoneContext, 'adapters' | 'keyrackGet' | 'shx'>,
): Promise<{ isAdmitted: true } | { isAdmitted: false; why: string }> => {
  // the grant must still stand
  const isInBook = await isPhoneContactInBook({
    seat: input.seat,
    address: input.to,
  });
  if (!isInBook)
    return { isAdmitted: false, why: 'the contact is no longer granted' };

  // the writer must be that contact, as its adapter judges by the contact's own keys
  const { adapter, address } = asPhoneTargetOfAdapterFromInput(
    { raw: input.to },
    context,
  );
  if (!adapter.contact)
    return { isAdmitted: false, why: 'the app names no contact to admit' };
  const keysOfContact = await getAllPhoneAuthKeysOfReach(
    {
      keys: adapter.contact.keys({ address }),
      reach: address.canonical,
    },
    context,
  );
  return adapter.contact.admits({
    address,
    writer: input.writer,
    credentials: asPhoneCredentialsOfKeys({ keys: keysOfContact }),
  });
};
