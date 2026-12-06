import { given, then, when } from 'test-fns';

import { PhoneAddress } from '@src/domain.objects/phone/PhoneAddress';
import { PhonePeer } from '@src/domain.objects/phone/PhonePeer';
import { PhoneSelf } from '@src/domain.objects/phone/PhoneSelf';

import { asPhoneAddressString } from '../address/asPhoneAddressString';
import { asPhoneGroupNew } from './asPhoneGroupNew';

const asPeer = (clone: string) =>
  new PhonePeer({
    address: new PhoneAddress({
      grove: 'driftwood',
      tree: 'tidepool',
      clone,
    }),
    treeDir: null,
    serial: null,
    reachState: null,
  });
const self = new PhoneSelf({
  serial: 'serial-bert',
  treeDir: '/tmp/tidepool',
  address: new PhoneAddress({
    grove: 'driftwood',
    tree: 'tidepool',
    clone: 'bert',
  }),
});

describe('asPhoneGroupNew', () => {
  given('[case1] one peer', () => {
    when('[t0] a new group is asked for', () => {
      then('it returns null', () => {
        expect(asPhoneGroupNew({ peers: [asPeer('mina')], self })).toEqual(
          null,
        );
      });
    });
  });

  given('[case2] two peers', () => {
    when('[t0] a new group is asked for', () => {
      then('it returns a group of the sender then each peer', () => {
        const group = asPhoneGroupNew({
          peers: [asPeer('mina'), asPeer('sandpine')],
          self,
        });
        expect(group?.members).toEqual([
          asPhoneAddressString(self.address),
          asPhoneAddressString(asPeer('mina').address),
          asPhoneAddressString(asPeer('sandpine').address),
        ]);
      });
    });
  });
});
