import { given, then, when } from 'test-fns';

import { asPhoneTextWaitLogLine } from './asPhoneTextWaitLogLine';

const RECORD = {
  uuid: '7f3e9a02-41c6-4b0e-9d2a-0c5e8f1a3b77',
  to: 'phone://grove=bert-laptop/tree=svc-lessons.beav.feat-book-a-lesson/clone=foreman',
};
const HEAD = `text ${RECORD.uuid} → ${RECORD.to}`;

const TEST_CASES = [
  {
    description: 'a stalled text',
    stalled: true,
    reason:
      "withheld 10m+: peer input box reads as typed text; suspect: stale host bundle — the seat spawned before this tree's rhachet 1.54.2; check: x; cure: y",
    expect: `${HEAD}: STALLED withheld 10m+; suspect: stale host bundle`,
  },
  {
    description: 'a text stalled behind a head',
    stalled: true,
    reason: 'behind 3d9b41e7',
    expect: `${HEAD}: STALLED behind 3d9b41e7`,
  },
  {
    description: 'a text that waits, unmarked',
    stalled: false,
    reason: 'peer at a modal',
    expect: `${HEAD}: QUEUED peer at a modal`,
  },
  {
    description: 'a text whose mark cleared, with no reason',
    stalled: false,
    reason: null,
    expect: `${HEAD}: QUEUED`,
  },
];

describe('asPhoneTextWaitLogLine', () => {
  TEST_CASES.forEach((thisCase, index) =>
    given(`[case${index + 1}] ${thisCase.description}`, () => {
      when('[t0] its log line is rendered', () => {
        then('it names the wait in one short line', () => {
          expect(
            asPhoneTextWaitLogLine({
              record: RECORD,
              stalled: thisCase.stalled,
              reason: thisCase.reason,
            }),
          ).toEqual(thisCase.expect);
        });
      });
    }),
  );
});
