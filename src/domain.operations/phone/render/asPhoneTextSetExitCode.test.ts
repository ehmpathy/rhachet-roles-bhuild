import { given, then, when } from 'test-fns';

import type { PhoneMailboxEntry } from '@src/access/daos/daoPhoneMailbox';
import { PhoneTextRecord } from '@src/domain.objects/phone/PhoneTextRecord';

import { asPhoneTextSetExitCode } from './asPhoneTextSetExitCode';

const SEAT =
  'phone://grove=bert-laptop/tree=svc-lessons.beav.feat-book-a-lesson/clone=mechanic';
const BERT = 'phone://slack=sandpine/member=bert';
const GHOST =
  'phone://grove=grove-sandpine-v20260901/tree=svc-lessons/clone=ghost';

const asEntry = (input: {
  to: string;
  status: PhoneTextRecord['status'];
}): PhoneMailboxEntry => ({
  path: `/tmp/${input.to.length}.json`,
  record: new PhoneTextRecord({
    uuid: '5d1c2e7a-8b40-4f19-a3c6-9e0b7d2f4a11',
    way: 'out',
    group: null,
    re: null,
    from: SEAT,
    to: input.to,
    what: 'the lesson reminders went out',
    status: input.status,
    reason:
      input.status === 'DELIVERED' || input.status === 'QUEUED'
        ? null
        : 'a reason',
    exid: null,
  }),
});

const TEST_CASES = [
  {
    description: 'a slack text delivered exits 0',
    entries: [asEntry({ to: BERT, status: 'DELIVERED' })],
    expect: 0,
  },
  {
    description: 'a slack text refused exits 2',
    entries: [asEntry({ to: BERT, status: 'REFUSED' })],
    expect: 2,
  },
  {
    description: 'a slack text faulted exits 1',
    entries: [asEntry({ to: BERT, status: 'FAULTED' })],
    expect: 1,
  },
  {
    description: 'a clone text queued exits 0',
    entries: [asEntry({ to: SEAT, status: 'QUEUED' })],
    expect: 0,
  },
  {
    description:
      'a clone text a far grove refused in the call still exits 0, as it always has',
    entries: [asEntry({ to: GHOST, status: 'REFUSED' })],
    expect: 0,
  },
  {
    description: 'a refusal outranks a fault',
    entries: [
      asEntry({ to: BERT, status: 'FAULTED' }),
      asEntry({ to: BERT, status: 'REFUSED' }),
    ],
    expect: 2,
  },
] as const;

describe('asPhoneTextSetExitCode', () => {
  TEST_CASES.map((thisCase) =>
    given(thisCase.description, () => {
      when('[t0] the exit code is read', () => {
        then(`it is ${thisCase.expect}`, () => {
          expect(
            asPhoneTextSetExitCode({ entries: [...thisCase.entries] }),
          ).toEqual(thisCase.expect);
        });
      });
    }),
  );
});
