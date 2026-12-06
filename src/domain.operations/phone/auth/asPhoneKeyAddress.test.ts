import { given, then, when } from 'test-fns';

import { asPhoneKeyAddress } from './asPhoneKeyAddress';
import { getAllPhoneKeyAddresses } from './getAllPhoneKeyAddresses';

const TEST_CASES = [
  {
    description: 'os.secure keeps the workspace as the reach',
    given: {
      key: 'PHONE_SLACK_BOT_TOKEN',
      reach: 'phone://slack=sandpine',
      vault: 'os.secure',
    },
    expect: { key: 'PHONE_SLACK_BOT_TOKEN', reach: 'phone://slack=sandpine' },
  },
  {
    description:
      'aws.params, which refuses a reach, carries it in the key name',
    given: {
      key: 'PHONE_SLACK_BOT_TOKEN',
      reach: 'phone://slack=sandpine',
      vault: 'aws.params',
    },
    expect: { key: 'PHONE_SLACK_BOT_TOKEN__sandpine', reach: null },
  },
  {
    description: 'a member id on aws.params carries the workspace and the name',
    given: {
      key: 'PHONE_SLACK_MEMBER',
      reach: 'phone://slack=sandpine/member=bert',
      vault: 'aws.params',
    },
    expect: { key: 'PHONE_SLACK_MEMBER__sandpine__bert', reach: null },
  },
];

describe('asPhoneKeyAddress', () => {
  given('[case1] a key, a reach, and a vault', () => {
    TEST_CASES.forEach((thisCase, index) =>
      when(`[t${index}] ${thisCase.description}`, () => {
        then('the key sits where that vault can address it', () => {
          expect(asPhoneKeyAddress(thisCase.given)).toEqual(thisCase.expect);
        });
      }),
    );
  });

  given('[case2] a read that does not know the vault', () => {
    when('[t0] every place is listed', () => {
      then('the reach form comes first, then the scoped name', () => {
        expect(
          getAllPhoneKeyAddresses({
            key: 'PHONE_SLACK_MEMBER',
            reach: 'phone://slack=sandpine/member=bert',
          }),
        ).toEqual([
          {
            key: 'PHONE_SLACK_MEMBER',
            reach: 'phone://slack=sandpine/member=bert',
          },
          { key: 'PHONE_SLACK_MEMBER__sandpine__bert', reach: null },
        ]);
      });
    });
  });
});
