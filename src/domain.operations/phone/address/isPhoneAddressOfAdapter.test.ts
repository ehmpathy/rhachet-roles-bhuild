import { given, then, when } from 'test-fns';

import { isPhoneAddressOfAdapter } from './isPhoneAddressOfAdapter';

const TEST_CASES = [
  {
    description: 'a slack member address is an adapter address',
    given: { raw: 'phone://slack=sandpine/member=bert' },
    expect: { output: true },
  },
  {
    description: 'a slack channel address is an adapter address',
    given: { raw: 'phone://slack=sandpine/channel=general' },
    expect: { output: true },
  },
  {
    description: 'a grove address is not an adapter address',
    given: { raw: 'phone://grove=bert-laptop/tree=b/clone=c' },
    expect: { output: false },
  },
  {
    description: 'a seat slug is not an adapter address, it lacks the prefix',
    given: { raw: '@:mechanic' },
    expect: { output: false },
  },
  {
    description: 'a bare prefix is not an adapter address',
    given: { raw: 'phone://' },
    expect: { output: false },
  },
  {
    description: 'an empty first key is not an adapter address',
    given: { raw: 'phone://=x' },
    expect: { output: false },
  },
  {
    description:
      'a grove address with keys out of order is the grove, as the cast reads it',
    given: { raw: 'phone://tree=b/grove=bert-laptop/clone=c' },
    expect: { output: false },
  },
  {
    description: 'a grove address led by clone is the grove too',
    given: { raw: 'phone://clone=c/grove=bert-laptop/tree=b' },
    expect: { output: false },
  },
];

describe('isPhoneAddressOfAdapter', () => {
  given('[case1] each raw address', () => {
    TEST_CASES.forEach((thisCase, index) =>
      when(`[t${index}] ${thisCase.description}`, () => {
        then('the verdict matches', () => {
          expect(isPhoneAddressOfAdapter(thisCase.given)).toEqual(
            thisCase.expect.output,
          );
        });
      }),
    );
  });
});
