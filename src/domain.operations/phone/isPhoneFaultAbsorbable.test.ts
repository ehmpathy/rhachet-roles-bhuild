import {
  BadRequestError,
  ConstraintError,
  MalfunctionError,
} from 'helpful-errors';
import { given, then, when } from 'test-fns';

import { isPhoneFaultAbsorbable } from './isPhoneFaultAbsorbable';

const TEST_CASES = [
  {
    description: 'absorbs an fs fault, by its code',
    given: {
      error: Object.assign(new Error('no such dir'), { code: 'ENOENT' }),
    },
    expect: { output: true },
  },
  {
    description: 'absorbs a network fault from another realm, by its code',
    given: { error: { code: 'ECONNRESET', message: 'socket hang up' } },
    expect: { output: true },
  },
  {
    description: 'absorbs a named refusal of our own',
    given: { error: new ConstraintError('the inbox text is malformed') },
    expect: { output: true },
  },
  {
    description: 'absorbs a named malfunction of our own',
    given: { error: new MalfunctionError('the receiver socket refused') },
    expect: { output: true },
  },
  {
    description: 'absorbs a bad request of our own',
    given: { error: new BadRequestError('the reach is not a slack reach') },
    expect: { output: true },
  },
  {
    description: 'rejects a TypeError, a defect',
    given: { error: new TypeError('cannot read a field of undefined') },
    expect: { output: false },
  },
  {
    description: 'rejects a RangeError, a defect',
    given: { error: new RangeError('invalid array length') },
    expect: { output: false },
  },
  {
    description: 'rejects a bare Error with no code, a defect',
    given: { error: new Error('unexpected') },
    expect: { output: false },
  },
  {
    description: 'rejects a thrown string',
    given: { error: 'boom' },
    expect: { output: false },
  },
];

describe('isPhoneFaultAbsorbable', () => {
  given('[case1] each fault that is thrown', () => {
    TEST_CASES.forEach((thisCase, index) =>
      when(`[t${index}] ${thisCase.description}`, () => {
        then('the verdict matches', () => {
          expect(isPhoneFaultAbsorbable(thisCase.given)).toEqual(
            thisCase.expect.output,
          );
        });
      }),
    );
  });
});
