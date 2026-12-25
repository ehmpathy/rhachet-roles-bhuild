import { MalfunctionError } from 'helpful-errors';
import { getError, given, then, when } from 'test-fns';

import { asGhRepoVisibilityFromJson } from './asGhRepoVisibilityFromJson';

const TEST_CASES_READ = [
  { stdout: '{"visibility":"PUBLIC"}', expect: 'public' },
  { stdout: '{"visibility":"PRIVATE"}', expect: 'private' },
  { stdout: '{"visibility":"INTERNAL"}', expect: 'internal' },
];

const TEST_CASES_OFF_SHAPE = [
  { description: 'malformed json', stdout: 'not json' },
  { description: 'an absent field', stdout: '{}' },
  { description: 'an empty value', stdout: '{"visibility":""}' },
  { description: 'an unknown enum', stdout: '{"visibility":"SECRET"}' },
  { description: 'a lowercase value', stdout: '{"visibility":"private"}' },
];

describe('asGhRepoVisibilityFromJson', () => {
  given('[case1] an answer in the enum gh declares', () => {
    when('[t0] the stdout is read', () => {
      TEST_CASES_READ.map((thisCase) =>
        then(`${thisCase.stdout} reads ${thisCase.expect}`, () => {
          expect(
            asGhRepoVisibilityFromJson({ stdout: thisCase.stdout }),
          ).toEqual(thisCase.expect);
        }),
      );
    });
  });

  given('[case2] an answer outside that enum', () => {
    when('[t0] the stdout is read', () => {
      TEST_CASES_OFF_SHAPE.map((thisCase) =>
        then(`${thisCase.description} throws, never reads private`, () => {
          const error = getError(() =>
            asGhRepoVisibilityFromJson({ stdout: thisCase.stdout }),
          );
          expect(error).toBeInstanceOf(MalfunctionError);
          expect(error.message).toContain('gh answered a repo visibility');
        }),
      );
    });
  });
});
