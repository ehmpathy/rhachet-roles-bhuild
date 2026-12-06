import { given, then, when } from 'test-fns';

import { asPhoneSlackAddressString } from './asPhoneSlackAddressString';
import { PhoneSlackAddress } from './PhoneSlackAddress';

const TEST_CASES = [
  {
    description: 'a member address',
    given: {
      address: new PhoneSlackAddress({
        workspace: 'sandpine',
        kind: 'member',
        name: 'bert',
      }),
    },
    expect: { output: 'phone://slack=sandpine/member=bert' },
  },
  {
    description: 'a channel address',
    given: {
      address: new PhoneSlackAddress({
        workspace: 'sandpine',
        kind: 'channel',
        name: 'tidepool',
      }),
    },
    expect: { output: 'phone://slack=sandpine/channel=tidepool' },
  },
  {
    description: 'a member address in another workspace',
    given: {
      address: new PhoneSlackAddress({
        workspace: 'driftwood',
        kind: 'member',
        name: 'mina',
      }),
    },
    expect: { output: 'phone://slack=driftwood/member=mina' },
  },
  {
    description: 'a channel address in another workspace',
    given: {
      address: new PhoneSlackAddress({
        workspace: 'driftwood',
        kind: 'channel',
        name: 'reef',
      }),
    },
    expect: { output: 'phone://slack=driftwood/channel=reef' },
  },
];

describe('asPhoneSlackAddressString', () => {
  given('[case1] each slack address', () => {
    TEST_CASES.forEach((thisCase, index) =>
      when(`[t${index}] ${thisCase.description}`, () => {
        then('the canonical string matches', () => {
          expect(asPhoneSlackAddressString(thisCase.given)).toEqual(
            thisCase.expect.output,
          );
        });
      }),
    );
  });
});
