import { randomUUID } from 'crypto';

import type { PhoneMailboxEntry } from '@src/access/daos/daoPhoneMailbox';
import type { PhoneGroup } from '@src/domain.objects/phone/PhoneGroup';
import type { PhoneSelf } from '@src/domain.objects/phone/PhoneSelf';
import { PhoneTextRecord } from '@src/domain.objects/phone/PhoneTextRecord';

import { asPhoneAddressesUnique } from '../address/asPhoneAddressesUnique';
import { asPhoneAddressFromInput } from '../address/asPhoneAddressFromInput';
import { asPhoneAddressString } from '../address/asPhoneAddressString';
import { asPhoneTargetFromInput } from '../address/asPhoneTargetFromInput';
import { setPhoneGroupCopies } from '../group/setPhoneGroupCopies';
import type { PhoneContext } from '../PhoneContext';
import { getAllPhonePeers } from '../peer/getAllPhonePeers';
import { genPhoneRefusal } from '../render/genPhoneRefusal';
import { asPhoneGroupNew } from './asPhoneGroupNew';
import { asPhoneTargetOfAdapterAlone } from './asPhoneTargetOfAdapterAlone';
import { assertPhonePeersAdmitted } from './assertPhonePeersAdmitted';
import { genPhoneRefusalOfNoPeer } from './genPhoneRefusalOfNoPeer';
import { getOnePhoneTextTargets } from './getOnePhoneTextTargets';
import { setPhoneTextCopies } from './setPhoneTextCopies';
import { setPhoneTextViaAdapter } from './setPhoneTextViaAdapter';

/**
 * .what = the most chars one text may carry
 * .why = a text is pasted whole into the peer's session; past this it is a document, and belongs
 *        in a file the text points to
 */
const PHONE_TEXT_CHARS_MAX = 8000;

/**
 * .what = sends a text to one peer or a group: into each receiver seat's inbox, QUEUED, with the
 *         sender's own `out` copy beside it; the receiver tree's daemon says it
 * .why = the send returns at once and the file is the queue, so a dead daemon or a reboot loses
 *        no text. admission is all-or-none: a typo never yields a half-sent group
 *
 * .note = all-or-none covers admission: every peer is checked before any record is written. the
 *         writes follow one per peer, so a crash mid-write may leave part of a group QUEUED (F18)
 * .note = the send keeps no daemon of its own. it returns the dir of each receiver tree on this
 *         grove, so the caller can wake that tree's daemon; a peer on another grove is written
 *         through the grove connection, and its grove's inbox wakes its own daemon
 * .note = a text into an app that hears replies files the sender's own tree on the replies roll
 *         before the post, and returns it to wake, so this grove's daemon listens for the answer
 *         the far end may send, however late
 */
export const setPhoneText = async (
  input: { into: string[]; what: string; re: string | null; self: PhoneSelf },
  context: PhoneContext,
): Promise<{
  entries: PhoneMailboxEntry[];
  duplicates: number;
  group: PhoneGroup | null;
  treeDirsToWake: string[];
}> => {
  const { self } = input;

  // a text must name a peer, or answer a text whose group it may reach
  if (input.into.length === 0 && input.re === null)
    throw genPhoneRefusalOfNoPeer();

  // a text must carry words
  if (!input.what.trim())
    throw genPhoneRefusal({
      vibe: 'bummer, that text is blank',
      headline: 'a text must carry words',
      nodes: [
        { text: "pass words: --what '...', or pipe them: --what @stdin" },
      ],
    });

  // a text must fit in a session
  if (input.what.length > PHONE_TEXT_CHARS_MAX)
    throw genPhoneRefusal({
      vibe: 'whoa, that text is a whole dam',
      headline: `a text holds at most ${PHONE_TEXT_CHARS_MAX} chars; this one holds ${input.what.length}`,
      nodes: [
        { text: 'send the gist, and name a file in the tree for the rest' },
      ],
    });

  // settle who it goes to: peers, a group by name, or the group of the text it answers
  const targets = await getOnePhoneTextTargets({
    into: input.into,
    re: input.re,
    self,
  });

  // a reply to a one-to-one text must still name its peer
  if (targets.raws.length === 0) throw genPhoneRefusalOfNoPeer();

  // an address into an outside app (slack) goes alone, and settles in the call
  const castsOfTarget = targets.raws.map((raw) =>
    asPhoneTargetFromInput(
      {
        raw,
        self: { grove: context.groveSelf, tree: self.address.tree },
      },
      context,
    ),
  );
  const targetOfAdapter = asPhoneTargetOfAdapterAlone({
    targets: castsOfTarget,
    group: targets.group,
  });
  if (targetOfAdapter) {
    // an app that hears replies files this tree on the replies roll BEFORE the post, so a kill
    // between the post and the return can not leave a delivered text whose reply finds no seat;
    // a filed tree whose text then fails costs one empty read per inbound text
    const treeDirsOfReplies = targetOfAdapter.adapter.receive
      ? [self.treeDir]
      : [];
    for (const treeDir of treeDirsOfReplies)
      await context.daemonRegistry.findsertOfReplies({ treeDir });

    const { entry } = await setPhoneTextViaAdapter(
      {
        adapter: targetOfAdapter.adapter,
        address: targetOfAdapter.address,
        what: input.what,
        re: targets.re,
        self,
      },
      context,
    );

    // an app that hears replies needs this grove's daemon up, else the reply the hello invites
    // finds no seat (F18); the wake is idempotent, so it rides every send
    return {
      entries: [entry],
      duplicates: 0,
      group: null,
      treeDirsToWake: treeDirsOfReplies,
    };
  }

  // cast each address, and look each peer up; a repeated peer is one peer
  const addresses = targets.raws.map((raw) =>
    asPhoneAddressFromInput({
      raw,
      self: { grove: context.groveSelf, tree: self.address.tree },
    }),
  );
  const addressesUnique = asPhoneAddressesUnique({ addresses });
  const peers = await getAllPhonePeers(
    { addresses: addressesUnique, self },
    context,
  );

  // admit each peer, or refuse the whole send
  await assertPhonePeersAdmitted(
    { peers, self, group: targets.group },
    context,
  );

  // a text to several peers rides a group: the one it named, or a new one, written to every member
  const group = targets.group ?? asPhoneGroupNew({ peers, self });
  if (group && !targets.group)
    await setPhoneGroupCopies({ group, peers, self }, context);

  // write each peer's copies, in --into order
  // .note = deliberate mutation: sequential writes, so the mailbox order follows the --into order
  const entries: PhoneMailboxEntry[] = [];
  for (const peer of peers)
    entries.push(
      await setPhoneTextCopies(
        {
          record: new PhoneTextRecord({
            uuid: randomUUID(),
            way: 'out',
            group: group?.uuid ?? null,
            re: targets.re?.record.uuid ?? null,
            from: asPhoneAddressString(self.address),
            to: asPhoneAddressString(peer.address),
            what: input.what,
            status: 'QUEUED',
            reason: null,
            exid: null,
          }),
          peer,
          self,
        },
        context,
      ),
    );
  const treeDirsToWake = [
    ...new Set(peers.flatMap((peer) => (peer.treeDir ? [peer.treeDir] : []))),
  ];
  return {
    entries,
    duplicates: addresses.length - addressesUnique.length,
    group,
    treeDirsToWake,
  };
};
