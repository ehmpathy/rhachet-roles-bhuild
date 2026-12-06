import { randomUUID } from 'crypto';

import { daoPhoneAdapterSends } from '@src/access/daos/daoPhoneAdapterSends';
import {
  daoPhoneMailbox,
  type PhoneMailboxEntry,
} from '@src/access/daos/daoPhoneMailbox';
import type { PhoneAddressOfAdapter } from '@src/domain.objects/phone/PhoneAddressOfAdapter';
import type { PhoneEmitOutcome } from '@src/domain.objects/phone/PhoneEmitOutcome';
import type { PhoneSelf } from '@src/domain.objects/phone/PhoneSelf';
import { PhoneTextRecord } from '@src/domain.objects/phone/PhoneTextRecord';

import type { PhoneAdapter } from '../adapters/PhoneAdapter';
import { asPhoneAddressString } from '../address/asPhoneAddressString';
import { delPhoneContactKeysIfIdWrong } from '../auth/delPhoneContactKeysIfIdWrong';
import { asPhoneContactsSetCommand } from '../contacts/asPhoneContactsSetCommand';
import { isPhoneContactInBook } from '../contacts/isPhoneContactInBook';
import type { PhoneContext } from '../PhoneContext';
import { asPhoneEmitOutcomeOfIdCleared } from './asPhoneEmitOutcomeOfIdCleared';
import { asPhoneEmitSettle } from './asPhoneEmitSettle';
import { asPhoneReplyTarget } from './asPhoneReplyTarget';
import { assertPhoneContactInBook } from './assertPhoneContactInBook';
import { assertPhoneSendsUnderCap } from './assertPhoneSendsUnderCap';
import { assertPhoneTextHasNoSecret } from './assertPhoneTextHasNoSecret';
import { genPhoneEmitOutcome } from './genPhoneEmitOutcome';
import { getAllPhoneCredentialsOfSend } from './getAllPhoneCredentialsOfSend';
import { getOnePhoneReplyRoot } from './getOnePhoneReplyRoot';
import { PHONE_ADAPTER_SENDS_CAP } from './PHONE_ADAPTER_SENDS_CAP';
import { setPhoneTextsViaAdapterFaultedIfStale } from './setPhoneTextsViaAdapterFaultedIfStale';

/**
 * .what = sends one text out through an adapter (slack), and settles it at once
 * .why = an outside app answers in the same call, so the send settles DELIVERED, REFUSED, or
 *        FAULTED before it returns; no daemon sits between the seat and the far end
 *
 * .note = gates, in order, all before a byte leaves: the contact book · the cap · a credential in
 *         the body · a reply needs the far-end id · the keys are present. only then is the out copy
 *         written QUEUED, claimed, emitted, and settled under its claim
 */
export const setPhoneTextViaAdapter = async (
  input: {
    adapter: PhoneAdapter;
    address: PhoneAddressOfAdapter;
    what: string;
    re: PhoneMailboxEntry | null;
    self: PhoneSelf;
  },
  context: PhoneContext & { nowMs?: () => number },
): Promise<{ entry: PhoneMailboxEntry; outcome: PhoneEmitOutcome }> => {
  const { adapter, address, self } = input;
  const seat = { treeDir: self.treeDir, clone: self.address.clone };
  const selfString = asPhoneAddressString(self.address);
  const nowMs = (context.nowMs ?? Date.now)();

  // a text a crashed send left QUEUED settles before a new one goes
  await setPhoneTextsViaAdapterFaultedIfStale({ self });

  // only a human grants a seat a human contact
  assertPhoneContactInBook({
    isInBook: await isPhoneContactInBook({
      seat,
      address: address.canonical,
    }),
    address,
    self: selfString,
    clone: self.address.clone,
  });

  // a seat in a loop is stopped before it floods a human
  // .note = the count and the append below are two steps with no lock: two sends of one seat at
  //         one instant can both pass, so the cap may land at cap + 1. that is safe: the cap stops
  //         a runaway loop, it is no quota, and the cost of the race is one extra text
  const sends = await daoPhoneAdapterSends.getAllWithin({
    ...seat,
    withinMs: PHONE_ADAPTER_SENDS_CAP.withinMs,
    nowMs,
  });
  assertPhoneSendsUnderCap({ sends, nowMs });

  // a credential never leaves the grove
  assertPhoneTextHasNoSecret({ what: input.what });

  // a reply threads on the far-end id of the first post of the thread it answers
  const reRoot = await getOnePhoneReplyRoot({
    re: input.re,
    address: address.canonical,
    self,
  });
  const target = asPhoneReplyTarget({ re: reRoot, address, adapter });

  // every key the send needs is read once, here, else the human is told which command sets it; the
  // values go to the adapter, so a relock mid-send can not throw from inside the post
  const { credentials, keysOfContact } = await getAllPhoneCredentialsOfSend(
    { adapter, address, clone: self.address.clone },
    context,
  );

  // count the send, write the out copy, and claim it
  const record = new PhoneTextRecord({
    uuid: randomUUID(),
    way: 'out',
    group: null,
    re: input.re?.record.uuid ?? null,
    from: selfString,
    to: address.canonical,
    what: input.what,
    status: 'QUEUED',
    reason: null,
    exid: null,
  });
  await daoPhoneAdapterSends.set({
    ...seat,
    send: { uuid: record.uuid, to: address.canonical, atMs: nowMs },
    withinMs: PHONE_ADAPTER_SENDS_CAP.withinMs,
  });
  // .note = the copy lands already claimed, so a stray sweep never sees it unclaimed mid-send
  const queued = await daoPhoneMailbox.genClaimed({
    ...seat,
    record,
    act: 'say',
  });

  // emit, then settle under the claim; the claim is released whatever the outcome
  try {
    const emitted = await genPhoneEmitOutcome(
      { adapter, address, record, target, self: selfString, credentials },
      context,
    );
    const { defect } = emitted;

    // a post refused for a wrong id clears that id, and its fix names the command to ask again
    const { isIdWrong, outcome } = asPhoneEmitOutcomeOfIdCleared({
      outcome: emitted.outcome,
      rerun: asPhoneContactsSetCommand({
        address: address.canonical,
        forClone: self.address.clone,
      }),
    });
    const entry = await daoPhoneMailbox.setSettled({
      entry: queued,
      ...asPhoneEmitSettle({ outcome }),
    });
    await delPhoneContactKeysIfIdWrong(
      { isIdWrong, keys: keysOfContact },
      context,
    );

    // a defect or a refusal fails loud, once its text has settled
    if (defect !== null) throw defect;
    return { entry, outcome };
  } finally {
    await daoPhoneMailbox.delClaim({ path: queued.path });
  }
};
