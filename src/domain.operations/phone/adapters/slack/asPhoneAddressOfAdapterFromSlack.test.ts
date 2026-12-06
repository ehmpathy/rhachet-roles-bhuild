import { given, then, when } from 'test-fns';

import { asPhoneAddressOfAdapterFromSlack } from './asPhoneAddressOfAdapterFromSlack';
import { PhoneSlackAddress } from './PhoneSlackAddress';

const TEST_CASES = [
  {
    description: 'a member address carries the adapter, root, and canonical',
    given: {
      address: new PhoneSlackAddress({
        workspace: 'sandpine',
        kind: 'member',
        name: 'bert',
      }),
    },
    expect: {
      adapter: 'slack',
      root: 'sandpine',
      canonical: 'phone://slack=sandpine/member=bert',
    },
  },
  {
    description: 'a channel address carries the adapter, root, and canonical',
    given: {
      address: new PhoneSlackAddress({
        workspace: 'driftwood',
        kind: 'channel',
        name: 'tidepool',
      }),
    },
    expect: {
      adapter: 'slack',
      root: 'driftwood',
      canonical: 'phone://slack=driftwood/channel=tidepool',
    },
  },
];

describe('asPhoneAddressOfAdapterFromSlack', () => {
  given('[case1] each slack address', () => {
    TEST_CASES.forEach((thisCase, index) =>
      when(`[t${index}] ${thisCase.description}`, () => {
        then('the core address matches', () => {
          const got = asPhoneAddressOfAdapterFromSlack(thisCase.given);
          expect(got.adapter).toEqual(thisCase.expect.adapter);
          expect(got.root).toEqual(thisCase.expect.root);
          expect(got.canonical).toEqual(thisCase.expect.canonical);
        });
      }),
    );
  });
});
