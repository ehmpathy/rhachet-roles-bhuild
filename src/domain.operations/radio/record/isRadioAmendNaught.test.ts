import { given, then, when } from 'test-fns';

import { isRadioAmendNaught } from './isRadioAmendNaught';

const NONE = {
  auth: null,
  description: null,
  awaitingHuman: null,
  askRef: null,
};

const CASES = [
  {
    description: '[case1] no field named',
    given: NONE,
    expect: true,
  },
  {
    description: '[case2] only the auth named',
    given: { ...NONE, auth: 'as-human' },
    expect: false,
  },
  {
    description: '[case3] only the body named',
    given: { ...NONE, description: 'remind the surfer a day before' },
    expect: false,
  },
  {
    description: '[case4] only the human half of an ask named',
    given: { ...NONE, awaitingHuman: 'commander' },
    expect: false,
  },
  {
    description: '[case5] only the ref half of an ask named',
    given: { ...NONE, askRef: 'bulletin:x' },
    expect: false,
  },
  {
    description: '[case6] an empty body, which is still a named field',
    given: { ...NONE, description: '' },
    expect: false,
  },
];

describe('isRadioAmendNaught', () => {
  CASES.forEach((thisCase) =>
    given(thisCase.description, () => {
      when('[t0] the amend is read', () => {
        then(`it reads as ${thisCase.expect ? 'naught' : 'a change'}`, () => {
          expect(isRadioAmendNaught(thisCase.given)).toEqual(thisCase.expect);
        });
      });
    }),
  );
});
