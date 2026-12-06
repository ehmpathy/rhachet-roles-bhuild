import { given, then, when } from 'test-fns';

import type { SdkSlackUser } from '@src/access/sdks/sdkSlack';

import { isPhoneSlackUserTextable } from './isPhoneSlackUserTextable';

const MINA: SdkSlackUser = {
  id: 'U0FAKEMINA1',
  name: 'mina',
  realName: 'Mina Reef',
  displayName: '',
  isBot: false,
  isDeleted: false,
};

const TEST_CASES: {
  description: string;
  given: { user: SdkSlackUser };
  expect: { isTextable: boolean };
}[] = [
  {
    description: '[case1] an active person',
    given: { user: MINA },
    expect: { isTextable: true },
  },
  {
    description: '[case2] a deactivated member',
    given: { user: { ...MINA, isDeleted: true } },
    expect: { isTextable: false },
  },
  {
    description: '[case3] a bot',
    given: { user: { ...MINA, id: 'U0FAKEBOT01', isBot: true } },
    expect: { isTextable: false },
  },
  {
    description: '[case4] slackbot, which slack does not mark as a bot',
    given: { user: { ...MINA, id: 'USLACKBOT', name: 'slackbot' } },
    expect: { isTextable: false },
  },
];

describe('isPhoneSlackUserTextable', () => {
  TEST_CASES.forEach((thisCase) =>
    given(thisCase.description, () => {
      when('[t0] the user is judged', () => {
        then('only an active person is one a seat may text', () => {
          expect(isPhoneSlackUserTextable(thisCase.given)).toEqual(
            thisCase.expect.isTextable,
          );
        });
      });
    }),
  );
});
