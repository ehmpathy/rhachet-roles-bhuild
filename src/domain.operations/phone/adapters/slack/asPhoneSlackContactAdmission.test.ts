import { given, then, when } from 'test-fns';

import { PhoneAddressOfAdapter } from '@src/domain.objects/phone/PhoneAddressOfAdapter';

import { asPhoneSlackContactAdmission } from './asPhoneSlackContactAdmission';

const addressOfMina = new PhoneAddressOfAdapter({
  adapter: 'slack',
  root: 'sandpine',
  canonical: 'phone://slack=sandpine/member=mina',
});
const addressOfReef = new PhoneAddressOfAdapter({
  adapter: 'slack',
  root: 'sandpine',
  canonical: 'phone://slack=sandpine/channel=reef',
});
const idOfMina = {
  key: 'PHONE_SLACK_MEMBER_ID',
  role: 'target' as const,
  reach: addressOfMina.canonical,
  secret: 'U0MINA',
};

const TEST_CASES = [
  {
    description: 'the writer is the member the human set',
    given: {
      address: addressOfMina,
      writer: { exid: 'U0MINA' },
      credentials: [idOfMina],
    },
    expect: { isAdmitted: true, why: null },
  },
  {
    description: 'the writer is another member',
    given: {
      address: addressOfMina,
      writer: { exid: 'U0BERT' },
      credentials: [idOfMina],
    },
    expect: {
      isAdmitted: false,
      why: 'the writer is not the granted contact',
    },
  },
  {
    description: 'the contact has no member id set',
    given: {
      address: addressOfMina,
      writer: { exid: 'U0MINA' },
      credentials: [],
    },
    expect: {
      isAdmitted: false,
      why: 'the contact has no id to prove a writer',
    },
  },
  {
    description: 'the id set sits at another reach',
    given: {
      address: addressOfMina,
      writer: { exid: 'U0MINA' },
      credentials: [
        { ...idOfMina, reach: 'phone://slack=sandpine/member=bert' },
      ],
    },
    expect: {
      isAdmitted: false,
      why: 'the contact has no id to prove a writer',
    },
  },
  {
    description: 'the contact is a channel, even when the writer equals its id',
    given: {
      address: addressOfReef,
      writer: { exid: 'C0REEF' },
      credentials: [
        {
          key: 'PHONE_SLACK_CHANNEL_ID',
          role: 'target' as const,
          reach: addressOfReef.canonical,
          secret: 'C0REEF',
        },
      ],
    },
    expect: {
      isAdmitted: false,
      why: 'a channel grants a place to post, never a voice to hear',
    },
  },
];

describe('asPhoneSlackContactAdmission', () => {
  given('[case1] each writer a slack line may name [i007]', () => {
    TEST_CASES.forEach((thisCase, index) =>
      when(`[t${index}] ${thisCase.description}`, () => {
        then('the admission matches', () => {
          const got = asPhoneSlackContactAdmission(thisCase.given);
          expect(got.isAdmitted).toEqual(thisCase.expect.isAdmitted);
          expect('why' in got ? got.why : null).toEqual(thisCase.expect.why);
        });

        then('the why names no id', () => {
          const got = asPhoneSlackContactAdmission(thisCase.given);
          const why = 'why' in got ? got.why : '';
          expect(why).not.toContain(thisCase.given.writer.exid);
        });
      }),
    );
  });
});
