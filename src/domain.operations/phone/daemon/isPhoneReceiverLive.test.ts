import { given, then, when } from 'test-fns';

import type { PhoneReceiverOne } from './genPhoneReceiversLive';
import { isPhoneReceiverLive } from './isPhoneReceiverLive';

const genReceiver = (input: { isEnded: boolean }): PhoneReceiverOne => ({
  stop: async () => {},
  isEnded: input.isEnded,
  defect: null,
  rest: null,
});

const TEST_CASES = [
  {
    description: 'an absent receiver is not live',
    given: { live: undefined },
    expect: { output: false },
  },
  {
    description: 'an ended receiver is not live',
    given: { live: genReceiver({ isEnded: true }) },
    expect: { output: false },
  },
  {
    description: 'an open receiver is live',
    given: { live: genReceiver({ isEnded: false }) },
    expect: { output: true },
  },
];

describe('isPhoneReceiverLive', () => {
  given('[case1] each receiver slot', () => {
    TEST_CASES.forEach((thisCase, index) =>
      when(`[t${index}] ${thisCase.description}`, () => {
        then('the verdict matches', () => {
          expect(isPhoneReceiverLive(thisCase.given)).toEqual(
            thisCase.expect.output,
          );
        });
      }),
    );
  });
});
