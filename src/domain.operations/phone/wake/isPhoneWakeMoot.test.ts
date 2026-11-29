import { given, when } from 'test-fns';

import { isPhoneWakeMoot } from './isPhoneWakeMoot';

const POST = { slug: 'swell-alert', saidAt: 'said-at-key' };

const TEST_CASES = [
  {
    description: 'an empty mark has seen naught',
    given: { seenMark: '', post: POST },
    expect: { output: false },
  },
  {
    description: 'a mark with the post key is moot',
    given: { seenMark: 'tide-chart|k1\nswell-alert|said-at-key\n', post: POST },
    expect: { output: true },
  },
  {
    description: 'a mark with the slug at another said-at is not moot',
    given: { seenMark: 'swell-alert|said-at-older\n', post: POST },
    expect: { output: false },
  },
  {
    description: 'a key that only contains the post key is not moot',
    given: { seenMark: 'big-swell-alert|said-at-key\n', post: POST },
    expect: { output: false },
  },
];

describe('isPhoneWakeMoot', () => {
  given('[case1] each case of the table', () => {
    when('[t0] the transformer runs on it', () => {
      test.each(TEST_CASES)('then: $description', (thisCase) => {
        expect(isPhoneWakeMoot(thisCase.given)).toEqual(thisCase.expect.output);
      });
    });
  });
});
