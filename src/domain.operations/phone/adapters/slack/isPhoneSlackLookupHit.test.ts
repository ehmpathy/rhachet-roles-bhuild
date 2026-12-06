import { given, then, when } from 'test-fns';

import { isPhoneSlackLookupHit } from './isPhoneSlackLookupHit';

const FIELDS = ['bert', 'Bert Rivers', 'display name Bertie'];

const TEST_CASES = [
  {
    description: '[case1] a null search',
    given: { search: null, fields: FIELDS },
    expect: { isHit: true },
  },
  {
    description: '[case2] a word in the handle, in another case',
    given: { search: 'BERT', fields: FIELDS },
    expect: { isHit: true },
  },
  {
    description: '[case3] a part of the real name',
    given: { search: 'rivers', fields: FIELDS },
    expect: { isHit: true },
  },
  {
    description: '[case4] two words, each in a field',
    given: { search: 'bert riv', fields: FIELDS },
    expect: { isHit: true },
  },
  {
    description: '[case5] two words, one of them absent',
    given: { search: 'bert zed', fields: FIELDS },
    expect: { isHit: false },
  },
  {
    description: '[case6] a word in no field',
    given: { search: 'mina', fields: FIELDS },
    expect: { isHit: false },
  },
];

describe('isPhoneSlackLookupHit', () => {
  TEST_CASES.forEach((thisCase) =>
    given(thisCase.description, () => {
      when('[t0] the fields are matched against the search', () => {
        then('it answers as the words sit in the fields', () => {
          expect(isPhoneSlackLookupHit(thisCase.given)).toEqual(
            thisCase.expect.isHit,
          );
        });
      });
    }),
  );
});
