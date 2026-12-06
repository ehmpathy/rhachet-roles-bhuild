import { randomUUID } from 'crypto';

import { PhoneGroup } from '@src/domain.objects/phone/PhoneGroup';
import type { PhonePeer } from '@src/domain.objects/phone/PhonePeer';
import type { PhoneSelf } from '@src/domain.objects/phone/PhoneSelf';

import { asPhoneAddressString } from '../address/asPhoneAddressString';

/**
 * .what = a new group of the sender and its peers, for a text to two or more; null for one peer
 */
export const asPhoneGroupNew = (input: {
  peers: PhonePeer[];
  self: PhoneSelf;
}): PhoneGroup | null =>
  input.peers.length > 1
    ? new PhoneGroup({
        uuid: randomUUID(),
        members: [
          asPhoneAddressString(input.self.address),
          ...input.peers.map((peer) => asPhoneAddressString(peer.address)),
        ],
      })
    : null;
