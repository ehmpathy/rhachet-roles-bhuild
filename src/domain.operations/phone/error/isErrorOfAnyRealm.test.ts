import { given, then, when } from 'test-fns';
import { runInNewContext } from 'vm';

import { isErrorOfAnyRealm } from './isErrorOfAnyRealm';

const TEST_CASES = [
  {
    description: 'an error of this realm',
    given: { value: new Error('EACCES: permission denied') },
    expect: { output: true },
  },
  {
    description: 'an error of another realm, which instanceof misses',
    given: { value: runInNewContext('new Error("EISDIR")') as unknown },
    expect: { output: true },
  },
  {
    description: 'a thrown string',
    given: { value: 'EACCES' },
    expect: { output: false },
  },
  {
    description: 'a thrown object shaped like an error',
    given: { value: { message: 'EACCES', code: 'EACCES' } },
    expect: { output: false },
  },
];

describe('isErrorOfAnyRealm', () => {
  TEST_CASES.forEach((thisCase, index) =>
    given(`[case${index + 1}] ${thisCase.description}`, () => {
      when('[t0] it is checked', () => {
        then('it reads as expected', () => {
          expect(isErrorOfAnyRealm(thisCase.given.value)).toEqual(
            thisCase.expect.output,
          );
        });
      });
    }),
  );
});
