import { given, then, when } from 'test-fns';

import { isPhoneReceiverAtRest } from './isPhoneReceiverAtRest';

const TEST_CASES = [
  {
    description: 'no rest on record is not at rest',
    given: { rests: {}, key: 'bert-laptop', nowMs: 1000 },
    expect: { output: false },
  },
  {
    description: 'an untilMs in the future is at rest',
    given: {
      rests: { 'bert-laptop': { faults: 1, untilMs: 2000 } },
      key: 'bert-laptop',
      nowMs: 1000,
    },
    expect: { output: true },
  },
  {
    description: 'an untilMs in the past is not at rest',
    given: {
      rests: { 'bert-laptop': { faults: 1, untilMs: 500 } },
      key: 'bert-laptop',
      nowMs: 1000,
    },
    expect: { output: false },
  },
  {
    description: 'an untilMs equal to nowMs is not at rest',
    given: {
      rests: { 'bert-laptop': { faults: 1, untilMs: 1000 } },
      key: 'bert-laptop',
      nowMs: 1000,
    },
    expect: { output: false },
  },
];

describe('isPhoneReceiverAtRest', () => {
  given('[case1] each rest record against the clock', () => {
    TEST_CASES.forEach((thisCase, index) =>
      when(`[t${index}] ${thisCase.description}`, () => {
        then('the verdict matches', () => {
          expect(isPhoneReceiverAtRest(thisCase.given)).toEqual(
            thisCase.expect.output,
          );
        });
      }),
    );
  });
});
