import { given, then, when } from 'test-fns';

import { isPhoneSeatQueuedAny } from './isPhoneSeatQueuedAny';

const UNREADABLE = {
  path: '/git/svc-lessons/mailbox/text.0009.in.json',
  reason: 'phone text record has an unknown shape',
  way: 'in' as const,
};

describe('isPhoneSeatQueuedAny', () => {
  given('[case1] a seat with naught that waits', () => {
    when('[t0] it is checked', () => {
      then('naught may wait', () => {
        expect(
          isPhoneSeatQueuedAny({ seat: { entries: [], unreadable: [] } }),
        ).toEqual(false);
      });
    });
  });

  given('[case2] a seat whose only record is unreadable', () => {
    when('[t0] it is checked', () => {
      then('aught may wait, so the seat is never dropped', () => {
        expect(
          isPhoneSeatQueuedAny({
            seat: { entries: [], unreadable: [UNREADABLE] },
          }),
        ).toEqual(true);
      });
    });
  });
});
