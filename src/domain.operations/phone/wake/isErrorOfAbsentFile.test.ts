import { given, when } from 'test-fns';

import { isErrorOfAbsentFile } from './isErrorOfAbsentFile';

const asErrnoError = (code: string): Error =>
  Object.assign(new Error(`${code}: fs fault`), { code });

const TEST_CASES = [
  {
    description: 'an ENOENT error names an absent file',
    given: { error: asErrnoError('ENOENT') },
    expect: { output: true },
  },
  {
    description: 'an EACCES error is a fault, not an absent file',
    given: { error: asErrnoError('EACCES') },
    expect: { output: false },
  },
  {
    description: 'a bare Error is not an absent file',
    given: { error: new Error('boom') },
    expect: { output: false },
  },
  {
    description: 'a thrown null is not an absent file',
    given: { error: null },
    expect: { output: false },
  },
];

describe('isErrorOfAbsentFile', () => {
  given('[case1] each case of the table', () => {
    when('[t0] the transformer runs on it', () => {
      test.each(TEST_CASES)('then: $description', (thisCase) => {
        expect(isErrorOfAbsentFile(thisCase.given)).toEqual(
          thisCase.expect.output,
        );
      });
    });
  });
});
