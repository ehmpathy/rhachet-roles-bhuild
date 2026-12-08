import { given, then, when } from 'test-fns';

import { PhoneTextRecord } from '@src/domain.objects/phone/PhoneTextRecord';

import { asPhoneTextFailNotice } from './asPhoneTextFailNotice';

const TREE = 'svc-lessons.beav.feat-book-a-lesson';
const REASON_STALLED =
  "withheld 10m+: peer input box reads as typed text; suspect: stale host bundle — the seat spawned before this tree's rhachet 1.54.2, so its host may run an older screen classifier; check: in tree svc-lessons.beav.feat-book-a-lesson → rhx clone get @:foreman --what buffer; cure: a ghost or an empty box → tear the seat down and re-enroll it; a human's text → let it clear";
const REASON_STALLED_UNREAD =
  "withheld 10m+: peer input box reads as typed text; suspect: unread — rhachet clone list failed, so stale and current can not be told apart; read the seat's spawn time by hand: rhx clone list; check: in tree svc-lessons.beav.feat-book-a-lesson → rhx clone get @:foreman --what buffer; cure: a ghost or an empty box → tear the seat down and re-enroll it; a human's text → let it clear";
const REASON_STALLED_MODAL =
  'withheld 10m+: peer at a modal; check: in tree svc-lessons.beav.feat-book-a-lesson → rhx clone get @:foreman --debug; cure: an attended seat clears the modal at its tty; a detached seat has none → tear it down and re-enroll it';

/**
 * .what = the mechanic's text to the foreman, with the fate the notice reports
 */
const genRecord = (input: {
  status: 'QUEUED' | 'REFUSED' | 'FAULTED';
  reason: string;
  stalled: boolean;
}): PhoneTextRecord =>
  new PhoneTextRecord({
    uuid: '7f3e9a02-41c6-4b0e-9d2a-0c5e8f1a3b77',
    way: 'out',
    group: null,
    re: null,
    from: `phone://grove=bert-laptop/tree=${TREE}/clone=mechanic`,
    to: `phone://grove=bert-laptop/tree=${TREE}/clone=foreman`,
    what: 'text me when green',
    ...input,
  });

const TEST_CASES = [
  {
    description: 'a stalled text with naught behind it',
    record: genRecord({
      status: 'QUEUED',
      reason: REASON_STALLED,
      stalled: true,
    }),
    behind: 0,
    expect: {
      title: 'is STALLED',
      has: 'once the peer clears',
      lacks: 'behind it',
    },
  },
  {
    description: 'a stalled text with two texts behind it',
    record: genRecord({
      status: 'QUEUED',
      reason: REASON_STALLED,
      stalled: true,
    }),
    behind: 2,
    expect: { title: 'is STALLED', has: '2 texts wait behind it', lacks: null },
  },
  {
    description: 'a text settled REFUSED',
    record: genRecord({
      status: 'REFUSED',
      reason: 'clone is dead',
      stalled: false,
    }),
    behind: 0,
    expect: { title: 'was REFUSED', has: 'reason: clone is dead', lacks: null },
  },
  {
    description: 'a text settled FAULTED',
    record: genRecord({
      status: 'FAULTED',
      reason: 'said, then its settle failed; not said again',
      stalled: false,
    }),
    behind: 0,
    expect: {
      title: 'was FAULTED',
      has: 'a resend may say it twice',
      lacks: null,
    },
  },
  {
    description: 'a stalled text whose host age was not read',
    record: genRecord({
      status: 'QUEUED',
      reason: REASON_STALLED_UNREAD,
      stalled: true,
    }),
    behind: 0,
    expect: {
      title: 'is STALLED',
      has: 'suspect: unread — rhachet clone list failed',
      lacks: 'stale host bundle',
    },
  },
  {
    description: 'a stalled text at a modal',
    record: genRecord({
      status: 'QUEUED',
      reason: REASON_STALLED_MODAL,
      stalled: true,
    }),
    behind: 0,
    expect: { title: 'is STALLED', has: '--debug', lacks: 'suspect:' },
  },
];

describe('asPhoneTextFailNotice', () => {
  TEST_CASES.forEach((thisCase, index) =>
    given(`[case${index + 1}] ${thisCase.description}`, () => {
      when('[t0] its notice is rendered', () => {
        const notice = asPhoneTextFailNotice({
          record: thisCase.record,
          behind: thisCase.behind,
        });

        then(
          'it names the fate and the next move, and reads as snapped',
          () => {
            expect(notice).toContain(`text 7f3e9a02 ${thisCase.expect.title}`);
            expect(notice).toContain(thisCase.expect.has);
            if (thisCase.expect.lacks)
              expect(notice).not.toContain(thisCase.expect.lacks);
            expect(notice).toMatchSnapshot();
          },
        );
      });
    }),
  );
});
