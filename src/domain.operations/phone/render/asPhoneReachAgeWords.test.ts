import { asPhoneReachAgeWords } from './asPhoneReachAgeWords';

const TEST_CASES = [
  { description: 'zero is 0s', given: { seconds: 0 }, expect: '0s' },
  { description: 'a fraction floors', given: { seconds: 9.8 }, expect: '9s' },
  { description: 'just under a minute', given: { seconds: 59 }, expect: '59s' },
  { description: 'one minute', given: { seconds: 60 }, expect: '1m' },
  {
    description: 'just under an hour',
    given: { seconds: 3599 },
    expect: '59m',
  },
  {
    description: 'two hours and change',
    given: { seconds: 7320 },
    expect: '2h',
  },
  {
    description: 'three days',
    given: { seconds: 3 * 86400 + 5 },
    expect: '3d',
  },
  {
    description: 'a clock skew below zero',
    given: { seconds: -4 },
    expect: '0s',
  },
];

describe('asPhoneReachAgeWords', () => {
  TEST_CASES.forEach((thisCase) =>
    test(thisCase.description, () => {
      expect(asPhoneReachAgeWords(thisCase.given)).toEqual(thisCase.expect);
    }),
  );
});
