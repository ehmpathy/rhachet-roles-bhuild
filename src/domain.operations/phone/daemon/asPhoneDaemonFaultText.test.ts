import { given, then, when } from 'test-fns';

import { asPhoneDaemonFaultText } from './asPhoneDaemonFaultText';

const genErrorWithoutStack = (input: { message: string }): Error => {
  const error = new Error(input.message);
  error.stack = undefined;
  return error;
};

const genErrorWithStack = (input: {
  message: string;
  stack: string;
}): Error => {
  const error = new Error(input.message);
  error.stack = input.stack;
  return error;
};

const TEST_CASES = [
  {
    description: 'an error with a stack',
    given: {
      error: genErrorWithStack({
        message: 'the reef is shut',
        stack: 'Error: the reef is shut\n    at tidepool (driftwood.ts:1:1)',
      }),
    },
    expect: {
      output: 'Error: the reef is shut\n    at tidepool (driftwood.ts:1:1)',
    },
  },
  {
    description: 'an error whose stack is undefined',
    given: { error: genErrorWithoutStack({ message: 'mina is away' }) },
    expect: { output: 'mina is away' },
  },
  {
    description: 'a thrown string',
    given: { error: 'bert went quiet' },
    expect: { output: 'bert went quiet' },
  },
  {
    description: 'a thrown plain object',
    given: { error: { reef: 'sandpine' } },
    expect: { output: '[object Object]' },
  },
];

describe('asPhoneDaemonFaultText', () => {
  given('[case1] each fault that is thrown', () => {
    TEST_CASES.forEach((thisCase, index) =>
      when(`[t${index}] ${thisCase.description}`, () => {
        then('the text matches', () => {
          expect(asPhoneDaemonFaultText(thisCase.given)).toEqual(
            thisCase.expect.output,
          );
        });
      }),
    );
  });
});
