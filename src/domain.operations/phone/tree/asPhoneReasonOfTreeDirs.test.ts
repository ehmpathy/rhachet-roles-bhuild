import { given, then } from 'test-fns';

import { asPhoneReasonOfTreeDirs } from './asPhoneReasonOfTreeDirs';

const TREE = 'svc-lessons.beav.feat-book-a-lesson';
const GROVE = 'grove-sandpine-v20260901';

const TEST_CASES = [
  {
    description: 'one dir answers the tree, so no reason',
    treeDirs: ['/home/bert/git/sandpine/svc-lessons'],
    expected: null,
  },
  {
    description: 'no dir answers the tree, so the reason names enroll',
    treeDirs: [],
    expected: `no tree ${TREE} on ${GROVE}; enroll it there: rhx enroll --roles dispatcher; then send it fresh`,
  },
  {
    description:
      'three dirs answer the tree, so the reason names the count and a rename',
    treeDirs: ['/a/svc-lessons', '/b/svc-lessons', '/c/svc-lessons'],
    expected: `tree ${TREE} names 3 dirs on ${GROVE}; rename one of them there, then send it fresh`,
  },
];

describe('asPhoneReasonOfTreeDirs', () => {
  given('[case1] a tree name and the dirs that answer it (i9)', () => {
    for (const thisCase of TEST_CASES)
      then(thisCase.description, () => {
        const reason = asPhoneReasonOfTreeDirs({
          tree: TREE,
          grove: GROVE,
          treeDirs: thisCase.treeDirs,
        });
        expect(reason).toEqual(thisCase.expected);
      });
  });
});
