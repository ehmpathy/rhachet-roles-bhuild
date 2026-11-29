import { given, when } from 'test-fns';

import { asGitWorktreeDirsFromPorcelain } from './asGitWorktreeDirsFromPorcelain';

const MAIN = [
  'worktree /home/bert/git/sandpine/svc-lessons',
  'HEAD 0000000000000000000000000000000000000001',
  'branch refs/heads/main',
].join('\n');
const FEAT = [
  'worktree /home/bert/git/sandpine/_worktrees/svc-lessons.feat',
  'HEAD 0000000000000000000000000000000000000002',
  'branch refs/heads/feat',
].join('\n');
const GONE = [
  'worktree /home/bert/git/sandpine/_worktrees/svc-lessons.gone',
  'HEAD 0000000000000000000000000000000000000003',
  'branch refs/heads/gone',
  'prunable gitdir file points to non-existent location',
].join('\n');

const TEST_CASES = [
  {
    description: 'one main checkout',
    given: { porcelain: `${MAIN}\n` },
    expect: { output: ['/home/bert/git/sandpine/svc-lessons'] },
  },
  {
    description: 'a main checkout and a worktree, in order',
    given: { porcelain: `${MAIN}\n\n${FEAT}\n` },
    expect: {
      output: [
        '/home/bert/git/sandpine/svc-lessons',
        '/home/bert/git/sandpine/_worktrees/svc-lessons.feat',
      ],
    },
  },
  {
    description: 'a prunable worktree is left out',
    given: { porcelain: `${MAIN}\n\n${GONE}\n\n${FEAT}\n` },
    expect: {
      output: [
        '/home/bert/git/sandpine/svc-lessons',
        '/home/bert/git/sandpine/_worktrees/svc-lessons.feat',
      ],
    },
  },
  {
    description: 'empty output names no dir',
    given: { porcelain: '' },
    expect: { output: [] },
  },
];

describe('asGitWorktreeDirsFromPorcelain', () => {
  given('[case1] each case of the table', () => {
    when('[t0] the transformer runs on it', () => {
      test.each(TEST_CASES)('then: $description', (thisCase) => {
        expect(asGitWorktreeDirsFromPorcelain(thisCase.given)).toEqual(
          thisCase.expect.output,
        );
      });
    });
  });
});
