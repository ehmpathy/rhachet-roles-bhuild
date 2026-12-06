import { given, then, when } from 'test-fns';

import type { SdkSlackUser } from '@src/access/sdks/sdkSlack';

import type { PhoneLookupEntry } from '../PhoneAdapter';
import { asPhoneSlackLookupEntryOfUser } from './asPhoneSlackLookupEntryOfUser';

const BERT: SdkSlackUser = {
  id: 'U0FAKEBERT1',
  name: 'bert',
  realName: 'Bert Rivers',
  displayName: '',
  isBot: false,
  isDeleted: false,
};

const TEST_CASES: {
  description: string;
  given: { user: SdkSlackUser };
  expect: { entry: PhoneLookupEntry };
}[] = [
  {
    description: '[case1] a member with a plain handle and a real name',
    given: { user: BERT },
    expect: {
      entry: {
        name: 'bert',
        title: 'Bert Rivers',
        id: 'U0FAKEBERT1',
        facts: [],
        isInviteOwed: false,
        address: 'phone://slack=sandpine/member=bert',
      },
    },
  },
  {
    description: '[case2] a display name that differs rides as a fact',
    given: { user: { ...BERT, displayName: 'Bertie' } },
    expect: {
      entry: {
        name: 'bert',
        title: 'Bert Rivers',
        id: 'U0FAKEBERT1',
        facts: ['display name Bertie'],
        isInviteOwed: false,
        address: 'phone://slack=sandpine/member=bert',
      },
    },
  },
  {
    description: '[case3] a display name equal to the real name adds no fact',
    given: { user: { ...BERT, displayName: 'Bert Rivers' } },
    expect: {
      entry: {
        name: 'bert',
        title: 'Bert Rivers',
        id: 'U0FAKEBERT1',
        facts: [],
        isInviteOwed: false,
        address: 'phone://slack=sandpine/member=bert',
      },
    },
  },
  {
    description: '[case4] no real name gives a null title',
    given: { user: { ...BERT, realName: '' } },
    expect: {
      entry: {
        name: 'bert',
        title: null,
        id: 'U0FAKEBERT1',
        facts: [],
        isInviteOwed: false,
        address: 'phone://slack=sandpine/member=bert',
      },
    },
  },
  {
    description:
      '[case5] a handle that is no plain address name gives a null address',
    given: { user: { ...BERT, name: 'Bert!' } },
    expect: {
      entry: {
        name: 'Bert!',
        title: 'Bert Rivers',
        id: 'U0FAKEBERT1',
        facts: [],
        isInviteOwed: false,
        address: null,
      },
    },
  },
];

describe('asPhoneSlackLookupEntryOfUser', () => {
  TEST_CASES.forEach((thisCase) =>
    given(thisCase.description, () => {
      when('[t0] the member is cast', () => {
        then('the line names it as the lookup shows it', () => {
          expect(
            asPhoneSlackLookupEntryOfUser({
              workspace: 'sandpine',
              user: thisCase.given.user,
            }),
          ).toEqual(thisCase.expect.entry);
        });
      });
    }),
  );
});
