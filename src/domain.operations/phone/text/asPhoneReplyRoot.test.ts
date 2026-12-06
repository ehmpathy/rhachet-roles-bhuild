import { given, then, when } from 'test-fns';

import type { PhoneMailboxEntry } from '@src/access/daos/daoPhoneMailbox';

import { asPhoneReplyRoot } from './asPhoneReplyRoot';

const BERT = 'phone://slack=sandpine/member=bert';
const SEAT = 'phone://grove=bert-laptop/tree=tidepool/clone=mechanic';
const FOREMAN = 'phone://grove=bert-laptop/tree=tidepool/clone=foreman';

/**
 * .what = one mailbox entry, with the fields the walk reads
 */
const genEntry = (input: {
  uuid: string;
  way: 'out' | 'in';
  re: string | null;
  to: string;
  from: string;
  exid: string | null;
}): PhoneMailboxEntry =>
  // .note = a test fixture: the walk reads only the record's link fields
  ({
    record: {
      uuid: input.uuid,
      way: input.way,
      re: input.re,
      to: input.to,
      from: input.from,
      exid: input.exid,
    },
  }) as unknown as PhoneMailboxEntry;

// the seat's first dm to bert: the thread root
const OUT_ROOT = genEntry({
  uuid: 'aaaaaaaa-0000-4000-8000-000000000001',
  way: 'out',
  re: null,
  to: BERT,
  from: SEAT,
  exid: '1700000000.000100',
});
// bert's reply in that thread, routed to the root
const IN_FIRST = genEntry({
  uuid: 'aaaaaaaa-0000-4000-8000-000000000002',
  way: 'in',
  re: OUT_ROOT.record.uuid,
  to: SEAT,
  from: BERT,
  exid: '1700000000.000200',
});
// the seat's reply to bert's line, posted in the thread
const OUT_REPLY = genEntry({
  uuid: 'aaaaaaaa-0000-4000-8000-000000000003',
  way: 'out',
  re: IN_FIRST.record.uuid,
  to: BERT,
  from: SEAT,
  exid: '1700000000.000300',
});
// a clone text the slack root once answered: off the thread's address
const CLONE_TEXT = genEntry({
  uuid: 'aaaaaaaa-0000-4000-8000-000000000004',
  way: 'in',
  re: null,
  to: SEAT,
  from: FOREMAN,
  exid: null,
});
const OUT_ROOT_OF_CLONE = genEntry({
  uuid: 'aaaaaaaa-0000-4000-8000-000000000005',
  way: 'out',
  re: CLONE_TEXT.record.uuid,
  to: BERT,
  from: SEAT,
  exid: '1700000000.000500',
});
// two texts whose links point at each other
const LOOP_A = genEntry({
  uuid: 'aaaaaaaa-0000-4000-8000-00000000000a',
  way: 'in',
  re: 'aaaaaaaa-0000-4000-8000-00000000000b',
  to: SEAT,
  from: BERT,
  exid: '1700000000.000a00',
});
const LOOP_B = genEntry({
  uuid: 'aaaaaaaa-0000-4000-8000-00000000000b',
  way: 'in',
  re: LOOP_A.record.uuid,
  to: SEAT,
  from: BERT,
  exid: '1700000000.000b00',
});
// a human's line whose root is not in this mailbox
const IN_ORPHAN = genEntry({
  uuid: 'aaaaaaaa-0000-4000-8000-000000000006',
  way: 'in',
  re: 'aaaaaaaa-0000-4000-8000-0000000000ff',
  to: SEAT,
  from: BERT,
  exid: '1700000000.000600',
});

const ENTRIES = [
  OUT_ROOT,
  IN_FIRST,
  OUT_REPLY,
  CLONE_TEXT,
  OUT_ROOT_OF_CLONE,
  LOOP_A,
  LOOP_B,
  IN_ORPHAN,
];

const CASES = [
  {
    description: 'a reply to the root itself threads on the root',
    given: { re: OUT_ROOT },
    expect: { uuid: OUT_ROOT.record.uuid },
  },
  {
    description:
      "a reply to the human's own line threads on the root it answered",
    given: { re: IN_FIRST },
    expect: { uuid: OUT_ROOT.record.uuid },
  },
  {
    description:
      "a reply to the seat's earlier reply threads on the root, not on that reply",
    given: { re: OUT_REPLY },
    expect: { uuid: OUT_ROOT.record.uuid },
  },
  {
    description: 'the walk stops at a text off the thread address',
    given: { re: OUT_ROOT_OF_CLONE },
    expect: { uuid: OUT_ROOT_OF_CLONE.record.uuid },
  },
  {
    description: 'a cycle of links ends, and yields the answered text',
    given: { re: LOOP_A },
    expect: { uuid: LOOP_A.record.uuid },
  },
  {
    description: 'a line whose root is absent yields the answered text',
    given: { re: IN_ORPHAN },
    expect: { uuid: IN_ORPHAN.record.uuid },
  },
];

describe('asPhoneReplyRoot', () => {
  CASES.forEach((one) =>
    given(one.description, () => {
      when('[t0] the reply root is found', () => {
        then('it names the text the reply threads under', () => {
          const root = asPhoneReplyRoot({
            re: one.given.re,
            entries: ENTRIES,
            address: BERT,
          });
          expect(root.record.uuid).toEqual(one.expect.uuid);
        });
      });
    }),
  );
});
