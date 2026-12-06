import { given, then, when } from 'test-fns';

import { asPhoneSlackThreadOfReply } from './asPhoneSlackThreadOfReply';

const CASES: {
  description: string;
  event: { threadTs: string | null; ts: string };
  thread: string | null;
}[] = [
  {
    description: '[case1] a line that names no thread',
    event: { threadTs: null, ts: '1764461000.000100' },
    thread: null,
  },
  {
    description: "[case2] a thread's own first line, which names itself",
    event: { threadTs: '1764461000.000100', ts: '1764461000.000100' },
    thread: null,
  },
  {
    description: '[case3] a reply in the thread of another line',
    event: { threadTs: '1764461000.000100', ts: '1764461200.000300' },
    thread: '1764461000.000100',
  },
];

describe('asPhoneSlackThreadOfReply', () => {
  CASES.forEach((thisCase) =>
    given(thisCase.description, () => {
      when('[t0] the thread of the line is read', () => {
        then(`it names ${thisCase.thread ?? 'no thread'}`, () => {
          expect(asPhoneSlackThreadOfReply({ event: thisCase.event })).toEqual(
            thisCase.thread,
          );
        });
      });
    }),
  );
});
