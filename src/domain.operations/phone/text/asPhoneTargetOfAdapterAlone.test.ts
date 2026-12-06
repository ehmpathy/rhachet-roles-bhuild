import { getError, given, then, when } from 'test-fns';

import { genSdkSlackLazy } from '@src/access/sdks/genSdkSlackLazy';
import { PhoneAddress } from '@src/domain.objects/phone/PhoneAddress';
import { PhoneAddressOfAdapter } from '@src/domain.objects/phone/PhoneAddressOfAdapter';
import { PhoneGroup } from '@src/domain.objects/phone/PhoneGroup';

import { genPhoneAdapterSlack } from '../adapters/slack/genPhoneAdapterSlack';
import type { PhoneTarget } from '../address/asPhoneTargetFromInput';
import { asPhoneTargetOfAdapterAlone } from './asPhoneTargetOfAdapterAlone';

const adapter = genPhoneAdapterSlack({
  sdk: genSdkSlackLazy({ apiUrl: null, timeoutMs: 1_000 }),
});
const targetOfBert: PhoneTarget = {
  adapter,
  address: new PhoneAddressOfAdapter({
    adapter: 'slack',
    root: 'sandpine',
    canonical: 'phone://slack=sandpine/member=bert',
  }),
};
const targetOfClone: PhoneTarget = {
  adapter: 'grove',
  address: new PhoneAddress({
    grove: 'driftwood',
    tree: 'tidepool',
    clone: 'mina',
  }),
};

describe('asPhoneTargetOfAdapterAlone', () => {
  given('[case1] only clones', () => {
    when('[t0] the send is checked', () => {
      then('it returns null', () => {
        expect(
          asPhoneTargetOfAdapterAlone({
            targets: [targetOfClone, targetOfClone],
            group: null,
          }),
        ).toEqual(null);
      });
    });
  });

  given('[case2] one human alone', () => {
    when('[t0] the send is checked', () => {
      then('it returns that adapter target', () => {
        const result = asPhoneTargetOfAdapterAlone({
          targets: [targetOfBert],
          group: null,
        });
        expect(result?.address.canonical).toEqual(
          'phone://slack=sandpine/member=bert',
        );
      });
    });
  });

  given('[case3] a human beside a clone', () => {
    when('[t0] the send is checked', () => {
      then(
        'it refuses, and names the channel form for many readers',
        async () => {
          const error = await getError(async () =>
            asPhoneTargetOfAdapterAlone({
              targets: [targetOfBert, targetOfClone],
              group: null,
            }),
          );
          expect(error.message).toContain('goes alone');
          expect(error.message).toContain(
            'many readers? use: --into phone://slack=sandpine/channel=<name>',
          );
        },
      );
    });
  });

  given('[case4] a human in a group send', () => {
    when('[t0] the send is checked', () => {
      then('it refuses', async () => {
        const error = await getError(async () =>
          asPhoneTargetOfAdapterAlone({
            targets: [targetOfBert],
            group: new PhoneGroup({ uuid: 'a-group', members: [] }),
          }),
        );
        expect(error.message).toContain('goes alone');
      });
    });
  });
});
