import { given, then, when } from 'test-fns';

import { asPhoneCredentialsOfKeys } from './asPhoneCredentialsOfKeys';

const REACH = 'phone://slack=sandpine';

const TEST_CASES = [
  {
    description: 'a key that was found yields one credential with its secret',
    given: {
      keys: [
        {
          key: 'PHONE_SLACK_BOT_TOKEN',
          role: 'bearer' as const,
          reach: REACH,
          found: { secret: 'fake-slack-bot-token-fake', vault: 'os.secure' },
        },
      ],
    },
    expect: [
      {
        key: 'PHONE_SLACK_BOT_TOKEN',
        role: 'bearer',
        reach: REACH,
        secret: 'fake-slack-bot-token-fake',
      },
    ],
  },
  {
    description: 'an absent key adds no credential',
    given: {
      keys: [
        {
          key: 'PHONE_SLACK_BOT_TOKEN',
          role: 'bearer' as const,
          reach: REACH,
          found: null,
        },
      ],
    },
    expect: [],
  },
  {
    description: 'found keys stay in order and absent keys are skipped',
    given: {
      keys: [
        {
          key: 'PHONE_SLACK_BOT_TOKEN',
          role: 'bearer' as const,
          reach: REACH,
          found: { secret: 'fake-slack-bot-token-fake', vault: 'os.secure' },
        },
        {
          key: 'PHONE_SLACK_MEMBER_BERT',
          role: 'target' as const,
          reach: REACH,
          found: null,
        },
        {
          key: 'PHONE_SLACK_CHANNEL_TIDEPOOL',
          role: 'target' as const,
          reach: REACH,
          found: { secret: 'C0FAKETIDE01', vault: 'os.direct' },
        },
      ],
    },
    expect: [
      {
        key: 'PHONE_SLACK_BOT_TOKEN',
        role: 'bearer',
        reach: REACH,
        secret: 'fake-slack-bot-token-fake',
      },
      {
        key: 'PHONE_SLACK_CHANNEL_TIDEPOOL',
        role: 'target',
        reach: REACH,
        secret: 'C0FAKETIDE01',
      },
    ],
  },
  {
    description: 'no keys yields no credentials',
    given: { keys: [] },
    expect: [],
  },
];

describe('asPhoneCredentialsOfKeys', () => {
  given('[case1] each read of keys', () => {
    TEST_CASES.forEach((thisCase, index) =>
      when(`[t${index}] ${thisCase.description}`, () => {
        then('the credentials match, and the vault is never carried', () => {
          expect(asPhoneCredentialsOfKeys(thisCase.given)).toEqual(
            thisCase.expect,
          );
        });
      }),
    );
  });
});
