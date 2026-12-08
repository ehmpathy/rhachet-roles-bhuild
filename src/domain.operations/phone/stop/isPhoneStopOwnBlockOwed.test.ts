import { isPhoneStopOwnBlockOwed } from './isPhoneStopOwnBlockOwed';

const NONE = {
  countTold: 0,
  countFaulted: 0,
  countUnsettled: 0,
  countUnreadable: 0,
  countInflight: 0,
  isUnsaidBlock: false,
};

const TEST_CASES = [
  { description: 'naught to say owes no block', given: NONE, expect: false },
  {
    description: 'a told text owes a block',
    given: { ...NONE, countTold: 1 },
    expect: true,
  },
  {
    description: 'a maybe-said text owes a block',
    given: { ...NONE, countFaulted: 1 },
    expect: true,
  },
  {
    description: 'a text the stop could not settle owes a block',
    given: { ...NONE, countUnsettled: 1 },
    expect: true,
  },
  {
    description: 'an unreadable record owes a block',
    given: { ...NONE, countUnreadable: 1 },
    expect: true,
  },
  {
    description: 'a text in flight alone owes no block, so the say lands',
    given: { ...NONE, countInflight: 1 },
    expect: false,
  },
  {
    description: 'a text in flight rides an unsaid block that runs anyway',
    given: { ...NONE, countInflight: 1, isUnsaidBlock: true },
    expect: true,
  },
];

describe('isPhoneStopOwnBlockOwed', () => {
  TEST_CASES.forEach((thisCase) =>
    test(thisCase.description, () => {
      expect(isPhoneStopOwnBlockOwed(thisCase.given)).toEqual(thisCase.expect);
    }),
  );
});
