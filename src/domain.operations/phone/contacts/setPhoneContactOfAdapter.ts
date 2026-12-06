import { daoPhoneContacts } from '@src/access/daos/daoPhoneContacts';
import type { PhoneAddressOfAdapter } from '@src/domain.objects/phone/PhoneAddressOfAdapter';
import type { PhoneSelf } from '@src/domain.objects/phone/PhoneSelf';
import { asPhoneAuthGenCommand } from '@src/domain.operations/phone/auth/asPhoneAuthGenCommand';
import { asPhoneContactsSetCommand } from '@src/domain.operations/phone/contacts/asPhoneContactsSetCommand';

import type { PhoneAdapter } from '../adapters/PhoneAdapter';
import { asPhoneAddressString } from '../address/asPhoneAddressString';
import { asPhoneAuthReachOfRoot } from '../auth/asPhoneAuthReachOfRoot';
import { asPhoneAuthVaultOfKeys } from '../auth/asPhoneAuthVaultOfKeys';
import { delPhoneContactKeys } from '../auth/delPhoneContactKeys';
import { genPhoneContactKeys } from '../auth/genPhoneContactKeys';
import { getAllPhoneCredentialsOfAddress } from '../auth/getAllPhoneCredentialsOfAddress';
import type { PhoneContext } from '../PhoneContext';
import { genPhoneMalfunction } from '../render/genPhoneMalfunction';
import { genPhoneRefusal } from '../render/genPhoneRefusal';

/**
 * .what = grants this seat a contact in an outside app (a human on slack), or revokes one
 * .why = only a human grants a seat the right to text a human: the grant needs a human at the
 *        terminal, the workspace's keys, the contact's id typed at keyrack's hidden prompt, and a
 *        hello that lands, before the address enters the seat's book
 *
 * .note = a revoke only narrows the book, so it needs no keys and no proof; the extant meter
 *         rule covers who may run it
 * .note = idempotent: a grant of a contact in the book whose ids are all in the keyrack is a no-op;
 *         no prompt, no hello. a contact in the book whose id is absent is asked for it again, proved
 *         with a hello, and reported as changed
 * .note = a REFUSED hello for a wrong id clears that id, so a rerun asks for it again
 * .note = a FAULTED hello is a MalfunctionError (exit 1) and keeps the id: the fault is slack's, so
 *         the id is not to blame, and a rerun asks for naught
 */
export const setPhoneContactOfAdapter = async (
  input: {
    mode: 'grant' | 'revoke';
    adapter: PhoneAdapter;
    address: PhoneAddressOfAdapter;
    self: PhoneSelf;
    isHuman: boolean;
  },
  context: PhoneContext & { log?: (line: string) => void },
): Promise<{
  address: string;
  contacts: string[];
  isChanged: boolean;
  checks: string[];
}> => {
  const { adapter, address, self } = input;
  const seat = { treeDir: self.treeDir, clone: self.address.clone };
  const { addresses: contactsBefore } = await daoPhoneContacts.getAll(seat);

  // a revoke narrows the book
  if (input.mode === 'revoke') {
    const { addresses: contacts, isChanged } = await daoPhoneContacts.setDelta({
      ...seat,
      add: [],
      del: [address.canonical],
    });
    return { address: address.canonical, contacts, isChanged, checks: [] };
  }

  // only a human grants a seat a human contact; no meter lifts this
  if (!input.isHuman || !context.isTty)
    throw genPhoneRefusal({
      vibe: 'bummer, only a human opens that line',
      headline: `a seat can not grant itself ${address.canonical}`,
      nodes: [
        {
          text: `a human runs, from his own terminal in this tree: ${asPhoneContactsSetCommand({ address: address.canonical, forClone: self.address.clone })}`,
        },
      ],
    });

  // the adapter must define how a contact is set up
  if (!adapter.contact)
    throw genPhoneRefusal({
      vibe: 'bummer, that app has no contacts to set up',
      headline: `${adapter.name} needs no contact`,
      nodes: [
        {
          text: `text it as is: rhx phone.text set --into ${address.canonical}`,
        },
      ],
    });

  // a contact is in place only when it is in the book AND each of its ids is in the keyrack; a
  // contact whose id is gone (cleared as wrong, or deleted) falls through, so the human is asked
  // for the id again; a contact in place makes a rerun buzz no phone
  const { keysOfAuth, keysOfContact: idsOfContact } =
    await getAllPhoneCredentialsOfAddress({ adapter, address }, context);
  const isInBook = contactsBefore.includes(address.canonical);
  const isIdPresent = idsOfContact.every((key) => key.found);
  if (isInBook && isIdPresent)
    return {
      address: address.canonical,
      contacts: contactsBefore,
      isChanged: false,
      checks: [],
    };

  // the workspace's keys come first; its vault is where the contact's id goes too
  const reachOfRoot = asPhoneAuthReachOfRoot({
    adapter: adapter.name,
    root: address.root,
  });
  const vault = asPhoneAuthVaultOfKeys({ keys: keysOfAuth });
  if (!vault)
    throw genPhoneRefusal({
      vibe: 'bummer, that workspace is not set up yet',
      headline: `no keys for ${reachOfRoot}`,
      nodes: [
        {
          text: `a human runs first: ${asPhoneAuthGenCommand({ reach: reachOfRoot, vault: null })}`,
        },
      ],
    });

  // each id the contact needs, typed by the human at keyrack's hidden prompt
  const { keys: keysOfContact } = await genPhoneContactKeys(
    { adapter, address, vault },
    context,
  );

  // the hello proves the contact works before it enters the book; the keys are read once, here,
  // and the hello posts with the values it was given
  const { credentials } = await getAllPhoneCredentialsOfAddress(
    { adapter, address },
    context,
  );
  const proof = await adapter.contact.prove(
    {
      address,
      self: asPhoneAddressString(self.address),
      credentials,
    },
    context,
  );
  // a hello refused for a wrong id clears that id, so the rerun asks for it again
  const isIdCleared = proof.fate === 'REFUSED' && proof.isIdWrong;
  if (isIdCleared)
    await delPhoneContactKeys({ keys: keysOfContact, vault }, context);
  const rerun = asPhoneContactsSetCommand({
    address: address.canonical,
    forClone: self.address.clone,
  });
  // a fault is the system's, not the caller's: slack gave no verdict on the hello or the id, so the
  // id is kept and a rerun asks for naught
  if (proof.fate === 'FAULTED')
    throw genPhoneMalfunction({
      vibe: 'bummer, the hello did not land',
      headline: `the hello to ${address.canonical} FAULTED: ${proof.reason}`,
      nodes: [
        {
          text: proof.mayHaveLanded
            ? 'slack may have the hello: look in slack before a rerun, since a rerun may post a second hello'
            : 'slack has no hello, so a rerun is safe',
        },
        {
          text: `the contact was not added; the id is kept, so a rerun will not ask for it: ${rerun}`,
        },
      ],
    });
  if (proof.fate === 'REFUSED')
    throw genPhoneRefusal({
      vibe: 'bummer, the hello did not land',
      headline: `the hello to ${address.canonical} was ${proof.fate}: ${proof.reason}`,
      nodes: [
        { text: proof.fix },
        {
          text: isIdCleared
            ? `the id was cleared; a rerun asks for it again: ${rerun}`
            : `the id is kept, so a rerun will not ask for it: ${rerun}`,
        },
      ],
    });

  // only now does the address enter the seat's book, against the book as it stands now: a grant
  // made by another pane while this one waited on the human and the hello is kept
  const { addresses: contacts } = await daoPhoneContacts.setDelta({
    ...seat,
    add: [address.canonical],
    del: [],
  });
  // each check the grant passed, so the human sees what is in place and where to look
  const checks = [
    `${adapter.name} auth for ${address.root} ✓`,
    ...keysOfContact.map((key) => `${key.label} ✓ in the keyrack, on ${vault}`),
    `a hello reached ${address.canonical} ✓ look in ${adapter.name}`,
  ];
  return { address: address.canonical, contacts, isChanged: true, checks };
};
