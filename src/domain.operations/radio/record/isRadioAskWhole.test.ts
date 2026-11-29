import { given, then, when } from 'test-fns';

import { isRadioAskWhole } from './isRadioAskWhole';

const CASES = [
  {
    description: '[case1] both halves named',
    given: {
      awaitingHuman: 'commander',
      askRef: 'bulletin:grant-issues-write',
    },
    expect: true,
  },
  {
    description: '[case2] neither half named',
    given: { awaitingHuman: null, askRef: null },
    expect: false,
  },
  {
    description: '[case3] a human with no ask',
    given: { awaitingHuman: 'commander', askRef: null },
    expect: false,
  },
  {
    description: '[case4] an ask with no human',
    given: { awaitingHuman: null, askRef: 'bulletin:x' },
    expect: false,
  },
  {
    description: '[case5] a blank human beside an ask',
    given: { awaitingHuman: '  ', askRef: 'bulletin:x' },
    expect: false,
  },
  {
    description: '[case6] a human beside a blank ask',
    given: { awaitingHuman: 'commander', askRef: '' },
    expect: false,
  },
  {
    description: '[case7] a legacy record with neither field',
    given: {},
    expect: false,
  },
];

describe('isRadioAskWhole', () => {
  CASES.forEach((thisCase) =>
    given(thisCase.description, () => {
      when('[t0] the pair is read', () => {
        then(`it reads as ${thisCase.expect ? 'whole' : 'not whole'}`, () => {
          expect(isRadioAskWhole(thisCase.given)).toEqual(thisCase.expect);
        });
      });
    }),
  );
});
