import { given, then, when } from 'test-fns';

import { PhoneAddressOfAdapter } from '@src/domain.objects/phone/PhoneAddressOfAdapter';

import { asPhoneSlackAddressFromAdapter } from './asPhoneSlackAddressFromAdapter';

const TEST_CASES = [
  {
    description: 'a member canonical reads back as a member address',
    given: {
      address: new PhoneAddressOfAdapter({
        adapter: 'slack',
        root: 'sandpine',
        canonical: 'phone://slack=sandpine/member=mina',
      }),
    },
    expect: { workspace: 'sandpine', kind: 'member', name: 'mina' },
  },
  {
    description: 'a channel canonical reads back as a channel address',
    given: {
      address: new PhoneAddressOfAdapter({
        adapter: 'slack',
        root: 'driftwood',
        canonical: 'phone://slack=driftwood/channel=reef',
      }),
    },
    expect: { workspace: 'driftwood', kind: 'channel', name: 'reef' },
  },
];

const TEST_CASES_OF_REFUSAL = [
  {
    description: 'a canonical with no member or channel part',
    given: {
      address: new PhoneAddressOfAdapter({
        adapter: 'slack',
        root: 'sandpine',
        canonical: 'phone://slack=sandpine',
      }),
    },
  },
  {
    description: 'a canonical with a workspace of a bad shape',
    given: {
      address: new PhoneAddressOfAdapter({
        adapter: 'slack',
        root: 'Sand Pine',
        canonical: 'phone://slack=Sand Pine/member=bert',
      }),
    },
  },
  {
    description: 'a canonical with no key at all',
    given: {
      address: new PhoneAddressOfAdapter({
        adapter: 'slack',
        root: '',
        canonical: 'phone://',
      }),
    },
  },
];

describe('asPhoneSlackAddressFromAdapter', () => {
  given('[case1] each canonical a slack address may carry', () => {
    TEST_CASES.forEach((thisCase, index) =>
      when(`[t${index}] ${thisCase.description}`, () => {
        then('the slack address matches', () => {
          const got = asPhoneSlackAddressFromAdapter(thisCase.given);
          expect(got.workspace).toEqual(thisCase.expect.workspace);
          expect(got.kind).toEqual(thisCase.expect.kind);
          expect(got.name).toEqual(thisCase.expect.name);
        });
      }),
    );
  });

  given('[case2] each canonical that is no slack address', () => {
    TEST_CASES_OF_REFUSAL.forEach((thisCase, index) =>
      when(`[t${index}] ${thisCase.description}`, () => {
        then('the read is refused loud', () => {
          expect(() =>
            asPhoneSlackAddressFromAdapter(thisCase.given),
          ).toThrow();
        });
      }),
    );
  });
});
