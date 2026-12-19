import { given, when } from 'test-fns';

import { isCloneReachedByBulletinTag } from './isCloneReachedByBulletinTag';

const TEST_CASES = [
  {
    description: '@all reaches a LIVE clone with a slug',
    given: { clone: { slug: 'mechanic', reachState: 'LIVE' }, tag: '@all' },
    expect: { output: true },
  },
  {
    description: '@all reaches a DEAF clone named only by its serial',
    given: { clone: { slug: null, reachState: 'DEAF' }, tag: '@all' },
    expect: { output: true },
  },
  {
    description: '@all never reaches a DEAD clone',
    given: { clone: { slug: 'mechanic', reachState: 'DEAD' }, tag: '@all' },
    expect: { output: false },
  },
  {
    description: 'role=director reaches the director',
    given: {
      clone: { slug: 'director', reachState: 'LIVE' },
      tag: 'role=director',
    },
    expect: { output: true },
  },
  {
    description: 'role=director never reaches the mechanic',
    given: {
      clone: { slug: 'mechanic', reachState: 'LIVE' },
      tag: 'role=director',
    },
    expect: { output: false },
  },
  {
    description: 'role=director never reaches a clone with no slug',
    given: { clone: { slug: null, reachState: 'LIVE' }, tag: 'role=director' },
    expect: { output: false },
  },
  {
    description: 'role=director never reaches a DEAD director',
    given: {
      clone: { slug: 'director', reachState: 'DEAD' },
      tag: 'role=director',
    },
    expect: { output: false },
  },
  {
    description: 'a tag of neither shape reaches no clone',
    given: { clone: { slug: 'director', reachState: 'LIVE' }, tag: 'director' },
    expect: { output: false },
  },
] as const;

describe('isCloneReachedByBulletinTag', () => {
  given('[case1] each case of the table', () => {
    when('[t0] the transformer runs on it', () => {
      test.each(TEST_CASES)('then: $description', (thisCase) => {
        expect(isCloneReachedByBulletinTag(thisCase.given)).toEqual(
          thisCase.expect.output,
        );
      });
    });
  });
});
