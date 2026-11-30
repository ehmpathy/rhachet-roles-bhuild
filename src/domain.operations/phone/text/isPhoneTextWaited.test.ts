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
  TEST_CASES.forEach((thisCase) =>
    test(thisCase.description, () => {
      expect(isPhoneTextWaited({ record: genRecord(thisCase.given) })).toEqual(
        thisCase.expect.waited,
      );
    }),
  );
});

describe('asPhoneTextKey', () => {
  test('keys a text by its way and full uuid, so an out and its in copy never share a key', () => {
    const record = genRecord({ status: 'QUEUED', reason: null });
    expect(asPhoneTextKey({ record })).toEqual(
      'out 7f3e9a02-d9b8-4e15-a6c3-71f20e4d9c05',
    );
    const copy = new PhoneTextRecord({ ...record, way: 'in' });
    expect(asPhoneTextKey({ record: copy })).not.toEqual(
      asPhoneTextKey({ record }),
    );
  });
});
