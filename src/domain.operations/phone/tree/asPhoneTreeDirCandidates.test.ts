import { given, then, when } from 'test-fns';

import { asPhoneTreeDirCandidates } from './asPhoneTreeDirCandidates';

describe('asPhoneTreeDirCandidates', () => {
  given('[case1] a git root with two org dirs', () => {
    when('[t0] the candidates for one tree are cast', () => {
      then(
        'each org offers its worktree, its mirror, and its main checkout',
        () => {
          expect(
            asPhoneTreeDirCandidates({
              gitRoot: '/home/bert/git',
              orgNames: ['sandpine', 'sandpine-archive'],
              tree: 'svc-lessons.beav.feat-book-a-lesson',
            }),
          ).toEqual([
            '/home/bert/git/sandpine/_worktrees/svc-lessons.beav.feat-book-a-lesson',
            '/home/bert/git/sandpine/_mirrors/svc-lessons.beav.feat-book-a-lesson',
            '/home/bert/git/sandpine/svc-lessons.beav.feat-book-a-lesson',
            '/home/bert/git/sandpine-archive/_worktrees/svc-lessons.beav.feat-book-a-lesson',
            '/home/bert/git/sandpine-archive/_mirrors/svc-lessons.beav.feat-book-a-lesson',
            '/home/bert/git/sandpine-archive/svc-lessons.beav.feat-book-a-lesson',
          ]);
        },
      );
    });
  });
});
