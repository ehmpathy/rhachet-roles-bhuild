import { given, then, when } from 'test-fns';

import { asPhoneKeysOfContactFound } from './asPhoneKeysOfContactFound';

const REACH = 'phone://slack=sandpine/member=bert';

describe('asPhoneKeysOfContactFound', () => {
  given('[case1] one key found, one absent', () => {
    when('[t0] the keys are cast', () => {
      const keys = asPhoneKeysOfContactFound({
        keys: [
          {
            key: 'PHONE_SLACK_MEMBER_ID',
            reach: REACH,
            found: { secret: 'U0FAKEBERT1', vault: 'os.secure' },
          },
          { key: 'PHONE_SLACK_OTHER_ID', reach: REACH, found: null },
        ],
      });

      then('only the found key is kept, with its vault, and no secret', () => {
        expect(keys).toEqual([
          { key: 'PHONE_SLACK_MEMBER_ID', reach: REACH, vault: 'os.secure' },
        ]);
      });
    });
  });
});
