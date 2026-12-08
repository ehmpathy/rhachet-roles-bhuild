import { given, then, when } from 'test-fns';

import { asPhoneSerialShort } from './asPhoneSerialShort';

const TEST_CASES = [
  {
    description: 'a full serial reads as its first 8 characters',
    given: { serial: '4c1e8b27-6a0f-4e15-a6c3-71f20e4d9c05' },
    expect: { output: '4c1e8b27' },
  },
  {
    description: 'a serial of 8 or fewer characters reads whole',
    given: { serial: 'ffff' },
    expect: { output: 'ffff' },
  },
];

describe('asPhoneSerialShort', () => {
  TEST_CASES.forEach((thisCase, index) =>
    given(`[case${index + 1}] ${thisCase.description}`, () => {
      when('[t0] it is cast', () => {
        then('it reads as expected', () => {
          expect(asPhoneSerialShort(thisCase.given)).toEqual(
            thisCase.expect.output,
          );
        });
      });
    }),
  );
});
