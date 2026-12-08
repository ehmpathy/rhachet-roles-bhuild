import { asIsoTimeStamp, subDuration } from 'iso-time';
import { given, then, when } from 'test-fns';

import { PHONE_TEXT_STALL_BOUND } from '@src/domain.objects/phone/PhoneTextStallBound';

import { isPhoneTextPastStallBound } from './isPhoneTextPastStallBound';

// a pinned instant, so the bound is judged the same on every run
const NOW = asIsoTimeStamp('2026-11-29T12:00:00.000Z');

const TEST_CASES = [
  { description: 'withheld 1 minute ago', ago: { minutes: 1 }, expect: false },
  { description: 'withheld 9 minutes ago', ago: { minutes: 9 }, expect: false },
  {
    description: 'withheld exactly 10 minutes ago',
    ago: { minutes: 10 },
    expect: true,
  },
  {
    description: 'withheld 11 minutes ago',
    ago: { minutes: 11 },
    expect: true,
  },
  { description: 'withheld 2 hours ago', ago: { hours: 2 }, expect: true },
];

describe('isPhoneTextPastStallBound', () => {
  given('[case1] the stall bound', () => {
    when('[t0] the bound is read', () => {
      then('it is ten minutes', () => {
        expect(PHONE_TEXT_STALL_BOUND).toEqual({ minutes: 10 });
      });
    });
  });

  // case1 is the bound itself, so the looped cases begin at case2
  TEST_CASES.forEach((thisCase, index) =>
    given(`[case${index + 2}] a text ${thisCase.description}`, () => {
      when('[t0] the bound is checked', () => {
        then(`past the bound = ${thisCase.expect}`, () => {
          const since = asIsoTimeStamp(subDuration(NOW, thisCase.ago));
          expect(isPhoneTextPastStallBound({ since, now: NOW })).toEqual(
            thisCase.expect,
          );
        });
      });
    }),
  );
});
