import { MalfunctionError } from 'helpful-errors';

import type { PhoneContactsUsesState } from '@src/access/daos/daoPhoneContactsUses';
import type { PhoneGroup } from '@src/domain.objects/phone/PhoneGroup';
import type { PhonePeer } from '@src/domain.objects/phone/PhonePeer';
import type { PhoneSelf } from '@src/domain.objects/phone/PhoneSelf';

import { asPhoneAddressString } from '../address/asPhoneAddressString';
import { getOnePhoneContactsUses } from '../contacts/getOnePhoneContactsUses';
import type { PhoneContext } from '../PhoneContext';
import { asPhonePeerRefusal } from '../peer/asPhonePeerRefusal';
import { getOnePhoneReach } from '../peer/getOnePhoneReach';

/**
 * .what = admits every peer, or throws the refusal of the first one refused
 * .note = the meter is read only for a refusal, so its grant names just the steps still owed
 * .note = a group mate is reached by its group alone, as the daemon checks at delivery: only the
 *         members of the group this text goes to are admitted as mates; a lone text admits none
 */
export const assertPhonePeersAdmitted = async (
  input: { peers: PhonePeer[]; self: PhoneSelf; group: PhoneGroup | null },
  context: PhoneContext,
): Promise<void> => {
  const { peers, self } = input;
  const reachAll = await getOnePhoneReach({ self }, context);
  const reach = {
    ...reachAll,
    groupMates: reachAll.groupMates.filter(
      (mate) => input.group?.members.includes(mate) ?? false,
    ),
  };
  const asRefusalOf = (one: {
    peer: PhonePeer;
    meter: PhoneContactsUsesState | null;
  }) =>
    asPhonePeerRefusal({
      peer: one.peer,
      self,
      reach,
      meter: one.meter,
      group: peers.length,
    });
  const peerRefused = peers.find(
    (peer) => asRefusalOf({ peer, meter: null }) !== null,
  );
  if (!peerRefused) return;
  const meter = await getOnePhoneContactsUses({ treeDir: self.treeDir });
  throw (
    asRefusalOf({ peer: peerRefused, meter }) ??
    new MalfunctionError(
      'a refused peer read as admitted once the meter was read',
      { peer: asPhoneAddressString(peerRefused.address) },
    )
  );
};
