import { given, then, when } from 'test-fns';

import { asPhoneKeyNameScoped } from './asPhoneKeyNameScoped';

const TEST_CASES = [
  {
    description: '[case1] a workspace reach',
    given: { key: 'PHONE_SLACK_BOT_TOKEN', reach: 'phone://slack=sandpine' },
    expect: { output: 'PHONE_SLACK_BOT_TOKEN__sandpine' },
  },
  {
    description: '[case2] a member reach',
    given: {
      key: 'PHONE_SLACK_MEMBER',
      reach: 'phone://slack=sandpine/member=bert',
    },
    expect: { output: 'PHONE_SLACK_MEMBER__sandpine__bert' },
  },
  {
    description: '[case3] a channel reach',
    given: {
      key: 'PHONE_SLACK_CHANNEL',
      reach: 'phone://slack=sandpine/channel=releases',
    },
    expect: { output: 'PHONE_SLACK_CHANNEL__sandpine__releases' },
  },
  {
    description: '[case4] a segment with no `=` adds no value',
    given: { key: 'PHONE_SLACK_MEMBER', reach: 'phone://slack=sandpine/bert' },
    expect: { output: 'PHONE_SLACK_MEMBER__sandpine' },
  },
  {
    description: '[case5] a segment that opens with `=` adds no value',
    given: { key: 'PHONE_SLACK_MEMBER', reach: 'phone://=sandpine' },
    expect: { output: 'PHONE_SLACK_MEMBER' },
  },
];

describe('asPhoneKeyNameScoped', () => {
  TEST_CASES.forEach((thisCase) =>
    given(thisCase.description, () => {
      when('[t0] the key name is scoped by its reach', () => {
        then('each segment value joins the key with `__`', () => {
          expect(asPhoneKeyNameScoped(thisCase.given)).toEqual(
            thisCase.expect.output,
          );
        });
      });
    }),
  );
});
