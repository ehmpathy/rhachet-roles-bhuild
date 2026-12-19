import { ConstraintError, MalfunctionError } from 'helpful-errors';
import { given, when } from 'test-fns';

import { isPhoneDeliveryFault } from './isPhoneDeliveryFault';

const asErrnoError = (code: string): Error =>
  Object.assign(new Error(`${code}: fs fault`), { code });

const TEST_CASES = [
  {
    description: 'a MalfunctionError from an sdk is a wake fault',
    given: { error: new MalfunctionError('rhachet clone list failed') },
    expect: { output: true },
  },
  {
    description: 'a ConstraintError is a wake fault',
    given: { error: new ConstraintError('no such clone') },
    expect: { output: true },
  },
  {
    description: 'an fs errno error is a wake fault',
    given: { error: asErrnoError('EACCES') },
    expect: { output: true },
  },
  {
    description: 'a bare Error is a defect, never a wake fault',
    given: { error: new Error('undefined is not a function') },
    expect: { output: false },
  },
  {
    description: 'a TypeError is a defect, never a wake fault',
    given: { error: new TypeError('cannot read slug of undefined') },
    expect: { output: false },
  },
  {
    description: 'a thrown text is a defect, never a wake fault',
    given: { error: 'boom' },
    expect: { output: false },
  },
  {
    description: 'a code that is no errno is a defect, never a wake fault',
    given: { error: Object.assign(new Error('odd'), { code: 'nope' }) },
    expect: { output: false },
  },
];

describe('isPhoneDeliveryFault', () => {
  given('[case1] each case of the table', () => {
    when('[t0] the transformer runs on it', () => {
      test.each(TEST_CASES)('then: $description', (thisCase) => {
        expect(isPhoneDeliveryFault(thisCase.given)).toEqual(
          thisCase.expect.output,
        );
      });
    });
  });
});
