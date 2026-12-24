import { given, then, when } from 'test-fns';

import { asTempDirSlug } from './asTempDirSlug';

describe('asTempDirSlug', () => {
  given('a prefix that ends in a dash', () => {
    when('[t0] the slug is read', () => {
      then('the trail dash is cut', () => {
        expect(asTempDirSlug({ prefix: 'test-git-repo-' })).toEqual(
          'test-git-repo',
        );
      });
    });
  });

  given('a prefix that ends in many dashes', () => {
    when('[t0] the slug is read', () => {
      then('every trail dash is cut', () => {
        expect(asTempDirSlug({ prefix: 'repo---' })).toEqual('repo');
      });
    });
  });

  given('a prefix with no trail dash', () => {
    when('[t0] the slug is read', () => {
      then('the prefix is kept, inner dashes too', () => {
        expect(asTempDirSlug({ prefix: 'test-git-repo' })).toEqual(
          'test-git-repo',
        );
      });
    });
  });
});
