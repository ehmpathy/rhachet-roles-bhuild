import { given, then, when } from 'test-fns';

import { asPhoneTextReasonLines } from './asPhoneTextReasonLines';

const REASON_STALLED =
  'withheld 10m+: peer input box reads as typed text; suspect: stale host bundle; check: in tree svc-lessons → rhx clone get @:foreman --what buffer; cure: a ghost → re-enroll the seat';

const TEST_CASES = [
  {
    description: 'a text with no reason',
    record: { reason: null, stalled: false },
    expect: { head: null, parts: [] },
  },
  {
    description: 'a wait reason, not stalled',
    record: { reason: 'peer input box reads as typed text', stalled: false },
    expect: { head: 'peer input box reads as typed text', parts: [] },
  },
  {
    description: 'a stall reason that names a suspect, a check, and a cure',
    record: { reason: REASON_STALLED, stalled: true },
    expect: {
      head: 'withheld 10m+: peer input box reads as typed text',
      parts: [
        'suspect: stale host bundle',
        'check: in tree svc-lessons → rhx clone get @:foreman --what buffer',
        'cure: a ghost → re-enroll the seat',
      ],
    },
  },
  {
    description: 'a stall behind a head, which names no parts',
    record: { reason: 'behind 7f3e9a02', stalled: true },
    expect: { head: 'behind 7f3e9a02', parts: [] },
  },
];

describe('asPhoneTextReasonLines', () => {
  TEST_CASES.forEach((thisCase, index) =>
    given(`[case${index + 1}] ${thisCase.description}`, () => {
      when('[t0] its reason is laid out', () => {
        then('it yields the head line and the child lines', () => {
          expect(asPhoneTextReasonLines({ record: thisCase.record })).toEqual(
            thisCase.expect,
          );
        });
      });
    }),
  );
});
