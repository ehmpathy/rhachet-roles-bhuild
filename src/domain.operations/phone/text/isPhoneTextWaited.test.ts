import { given, then, when } from 'test-fns';

import { PhoneTextRecord } from '@src/domain.objects/phone/PhoneTextRecord';
import type { PhoneTextStatus } from '@src/domain.objects/phone/PhoneTextStatus';

import { asPhoneTextKey } from './asPhoneTextKey';
import { isPhoneTextWaited } from './isPhoneTextWaited';

/**
 * .what = one `out` text, at a given status and reason
 */
const genRecord = (input: {
  status: PhoneTextStatus;
  reason: string | null;
}): PhoneTextRecord =>
  new PhoneTextRecord({
    uuid: '7f3e9a02-d9b8-4e15-a6c3-71f20e4d9c05',
    way: 'out',
    group: null,
    re: null,
    from: 'phone://grove=bert-laptop/tree=notebook/clone=director',
    to: 'phone://grove=bert-laptop/tree=svc-lessons.beav.feat-book-a-lesson/clone=mechanic',
    what: 'wax the longboards before the lesson',
    status: input.status,
    reason: input.reason,
  });

const TEST_CASES: {
  description: string;
  given: { status: PhoneTextStatus; reason: string | null };
  expect: { waited: boolean };
}[] = [
  {
    description: 'a QUEUED text with a reason has been waited',
    given: { status: 'QUEUED', reason: 'peer screen unread' },
    expect: { waited: true },
  },
  {
    description: 'a QUEUED text with no reason has not been tried yet',
    given: { status: 'QUEUED', reason: null },
    expect: { waited: false },
  },
  {
    description: 'a QUEUED text with an empty reason has not been tried yet',
    given: { status: 'QUEUED', reason: '' },
    expect: { waited: false },
  },
  {
    description:
      'a FAULTED text is not waited, even with a reason left on it: it waits on the sender, not the daemon',
    given: { status: 'FAULTED', reason: 'peer screen unread' },
    expect: { waited: false },
  },
  {
    description: 'a DELIVERED text is not waited',
    given: { status: 'DELIVERED', reason: null },
    expect: { waited: false },
  },
];

describe('isPhoneTextWaited', () => {
  TEST_CASES.forEach((thisCase, index) =>
    given(`[case${index + 1}] ${thisCase.description}`, () => {
      when('[t0] the text is read', () => {
        then('it is waited, or not', () => {
          expect(
            isPhoneTextWaited({ record: genRecord(thisCase.given) }),
          ).toEqual(thisCase.expect.waited);
        });
      });
    }),
  );
});

describe('asPhoneTextKey', () => {
  given('[case1] a text and its in copy', () => {
    when('[t0] each is keyed', () => {
      then(
        'the key is the way and the full uuid, so the two never share it',
        () => {
          const record = genRecord({ status: 'QUEUED', reason: null });
          const copy = new PhoneTextRecord({ ...record, way: 'in' });
          expect(asPhoneTextKey({ record })).toEqual(
            'out 7f3e9a02-d9b8-4e15-a6c3-71f20e4d9c05',
          );
          expect(asPhoneTextKey({ record: copy })).not.toEqual(
            asPhoneTextKey({ record }),
          );
        },
      );
    });
  });
});
