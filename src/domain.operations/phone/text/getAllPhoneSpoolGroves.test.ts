import type { PhoneMailboxEntry } from '@src/access/daos/daoPhoneMailbox';
import { PhoneTextRecord } from '@src/domain.objects/phone/PhoneTextRecord';

import { getAllPhoneSpoolGroves } from './getAllPhoneSpoolGroves';

/**
 * .what = one out entry to a director seat on a grove, QUEUED with a reason
 */
const genEntry = (input: {
  grove: string;
  reason: string | null;
}): PhoneMailboxEntry => ({
  path: '/mailbox/text.0001.out.json',
  record: new PhoneTextRecord({
    uuid: '7f3e9a02-d9b8-4e15-a6c3-71f20e4d9c05',
    way: 'out',
    group: null,
    re: null,
    from: 'phone://grove=grove-sandpine-v20260901/tree=svc-lessons/clone=mechanic',
    to: `phone://grove=${input.grove}/tree=notebook/clone=director`,
    what: 'book-a-lesson is green',
    status: 'QUEUED',
    reason: input.reason,
  }),
});

const TEST_CASES = [
  {
    description: 'an empty thread names no grove',
    given: { entries: [] },
    expect: { groves: [] },
  },
  {
    description: 'a text queued for another reason names no grove',
    given: {
      entries: [genEntry({ grove: 'pop-os', reason: 'peer at a modal' })],
    },
    expect: { groves: [] },
  },
  {
    description: 'two texts spooled for one grove name it once',
    given: {
      entries: [
        genEntry({ grove: 'pop-os', reason: 'spooled for pop-os' }),
        genEntry({ grove: 'pop-os', reason: 'spooled for pop-os' }),
      ],
    },
    expect: { groves: ['pop-os'] },
  },
  {
    description: 'texts spooled for two groves name each, in the order met',
    given: {
      entries: [
        genEntry({ grove: 'bert-laptop', reason: 'spooled for bert-laptop' }),
        genEntry({ grove: 'pop-os', reason: 'spooled for pop-os' }),
        genEntry({ grove: 'bert-laptop', reason: 'spooled for bert-laptop' }),
      ],
    },
    expect: { groves: ['bert-laptop', 'pop-os'] },
  },
];

describe('getAllPhoneSpoolGroves', () => {
  TEST_CASES.forEach((thisCase) =>
    test(thisCase.description, () => {
      expect(getAllPhoneSpoolGroves(thisCase.given)).toEqual(
        thisCase.expect.groves,
      );
    }),
  );
});
