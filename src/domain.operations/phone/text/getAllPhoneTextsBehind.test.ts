import { given, then, when } from 'test-fns';

import { PhoneTextRecord } from '@src/domain.objects/phone/PhoneTextRecord';
import type { PhoneTextStatus } from '@src/domain.objects/phone/PhoneTextStatus';

import { asPhoneTextKey } from './asPhoneTextKey';
import { getAllPhoneTextsBehind } from './getAllPhoneTextsBehind';

const DIRECTOR = 'phone://grove=bert-laptop/tree=notebook/clone=director';
const DECOMPOSER =
  'phone://grove=bert-laptop/tree=svc-lessons.beav.feat-book-a-lesson/clone=decomposer';
const MECHANIC =
  'phone://grove=bert-laptop/tree=svc-lessons.beav.feat-book-a-lesson/clone=mechanic';

/**
 * .what = one text the director sent (out) or received (in)
 */
const genRecord = (input: {
  uuid: string;
  way: 'out' | 'in';
  peer: string;
  status: PhoneTextStatus;
  reason: string | null;
}): PhoneTextRecord =>
  new PhoneTextRecord({
    uuid: input.uuid,
    way: input.way,
    group: null,
    re: null,
    from: input.way === 'out' ? DIRECTOR : input.peer,
    to: input.way === 'out' ? input.peer : DIRECTOR,
    what: 'split book-a-lesson into its stones',
    status: input.status,
    reason: input.reason,
  });

const FIRST_QUEUED = genRecord({
  uuid: '7f3e9a02-d9b8-4e15-a6c3-71f20e4d9c05',
  way: 'out',
  peer: DECOMPOSER,
  status: 'QUEUED',
  reason: 'peer screen unread',
});

const TEST_CASES = [
  {
    description: 'a later QUEUED text with no reason waits behind the first',
    given: {
      record: genRecord({
        uuid: '0c5e8f1a-41c6-4b0e-9d2a-0c5e8f1a3b77',
        way: 'out',
        peer: DECOMPOSER,
        status: 'QUEUED',
        reason: null,
      }),
      recordsEarlier: [FIRST_QUEUED],
    },
    expect: { uuid: FIRST_QUEUED.uuid },
  },
  {
    description: 'a third text waits behind the first, never the second',
    given: {
      record: genRecord({
        uuid: '20fa7ac9-4dfc-4cbc-be9f-7685b5672a14',
        way: 'out',
        peer: DECOMPOSER,
        status: 'QUEUED',
        reason: null,
      }),
      recordsEarlier: [
        FIRST_QUEUED,
        genRecord({
          uuid: '0c5e8f1a-41c6-4b0e-9d2a-0c5e8f1a3b77',
          way: 'out',
          peer: DECOMPOSER,
          status: 'QUEUED',
          reason: null,
        }),
      ],
    },
    expect: { uuid: FIRST_QUEUED.uuid },
  },
  {
    description: 'the first text of its line waits behind none',
    given: { record: FIRST_QUEUED, recordsEarlier: [] },
    expect: { uuid: null },
  },
  {
    description: 'a QUEUED text with its own reason waits behind none',
    given: {
      record: genRecord({
        uuid: '0c5e8f1a-41c6-4b0e-9d2a-0c5e8f1a3b77',
        way: 'out',
        peer: DECOMPOSER,
        status: 'QUEUED',
        reason: 'peer at a modal',
      }),
      recordsEarlier: [FIRST_QUEUED],
    },
    expect: { uuid: null },
  },
  {
    description: 'a DELIVERED text waits behind none',
    given: {
      record: genRecord({
        uuid: '0c5e8f1a-41c6-4b0e-9d2a-0c5e8f1a3b77',
        way: 'out',
        peer: DECOMPOSER,
        status: 'DELIVERED',
        reason: null,
      }),
      recordsEarlier: [FIRST_QUEUED],
    },
    expect: { uuid: null },
  },
  {
    description: 'an earlier text that landed frees the line',
    given: {
      record: genRecord({
        uuid: '0c5e8f1a-41c6-4b0e-9d2a-0c5e8f1a3b77',
        way: 'out',
        peer: DECOMPOSER,
        status: 'QUEUED',
        reason: null,
      }),
      recordsEarlier: [
        genRecord({
          uuid: '7f3e9a02-d9b8-4e15-a6c3-71f20e4d9c05',
          way: 'out',
          peer: DECOMPOSER,
          status: 'DELIVERED',
          reason: null,
        }),
      ],
    },
    expect: { uuid: null },
  },
  {
    description:
      'a head the daemon has not waited yet (no reason) names none: the head a tag names must carry the why',
    given: {
      record: genRecord({
        uuid: '0c5e8f1a-41c6-4b0e-9d2a-0c5e8f1a3b77',
        way: 'out',
        peer: DECOMPOSER,
        status: 'QUEUED',
        reason: null,
      }),
      recordsEarlier: [
        genRecord({
          uuid: '7f3e9a02-d9b8-4e15-a6c3-71f20e4d9c05',
          way: 'out',
          peer: DECOMPOSER,
          status: 'QUEUED',
          reason: null,
        }),
      ],
    },
    expect: { uuid: null },
  },
  {
    description: 'a QUEUED text to another seat is another line',
    given: {
      record: genRecord({
        uuid: '0c5e8f1a-41c6-4b0e-9d2a-0c5e8f1a3b77',
        way: 'out',
        peer: MECHANIC,
        status: 'QUEUED',
        reason: null,
      }),
      recordsEarlier: [FIRST_QUEUED],
    },
    expect: { uuid: null },
  },
  {
    description: 'a QUEUED text the other way is another line',
    given: {
      record: genRecord({
        uuid: '0c5e8f1a-41c6-4b0e-9d2a-0c5e8f1a3b77',
        way: 'in',
        peer: DECOMPOSER,
        status: 'QUEUED',
        reason: null,
      }),
      recordsEarlier: [FIRST_QUEUED],
    },
    expect: { uuid: null },
  },
  {
    description:
      'in the receiver thread, a later text from one sender waits behind its first',
    given: {
      record: genRecord({
        uuid: '0c5e8f1a-41c6-4b0e-9d2a-0c5e8f1a3b77',
        way: 'in',
        peer: DECOMPOSER,
        status: 'QUEUED',
        reason: null,
      }),
      recordsEarlier: [
        genRecord({
          uuid: '7f3e9a02-d9b8-4e15-a6c3-71f20e4d9c05',
          way: 'in',
          peer: DECOMPOSER,
          status: 'QUEUED',
          reason: 'peer screen unread',
        }),
      ],
    },
    expect: { uuid: '7f3e9a02-d9b8-4e15-a6c3-71f20e4d9c05' },
  },
  {
    description:
      'a text absent from its thread waits behind none, even with a waited head in the list',
    given: {
      record: genRecord({
        uuid: '0c5e8f1a-41c6-4b0e-9d2a-0c5e8f1a3b77',
        way: 'out',
        peer: DECOMPOSER,
        status: 'QUEUED',
        reason: null,
      }),
      recordsEarlier: [
        FIRST_QUEUED,
        genRecord({
          uuid: '20fa7ac9-4dfc-4cbc-be9f-7685b5672a14',
          way: 'out',
          peer: MECHANIC,
          status: 'DELIVERED',
          reason: null,
        }),
      ],
      isInThread: false,
    },
    expect: { uuid: null },
  },
];

describe('getAllPhoneTextsBehind', () => {
  TEST_CASES.forEach((thisCase, index) =>
    given(`[case${index + 1}] ${thisCase.description}`, () => {
      when('[t0] the text it waits behind is read', () => {
        then('it names the head of its line, or none', () => {
          const behind = getAllPhoneTextsBehind({
            thread:
              'isInThread' in thisCase.given && !thisCase.given.isInThread
                ? thisCase.given.recordsEarlier
                : [...thisCase.given.recordsEarlier, thisCase.given.record],
          });
          const ahead = behind.get(
            asPhoneTextKey({ record: thisCase.given.record }),
          );
          expect(ahead?.uuid ?? null).toEqual(thisCase.expect.uuid);
        });
      });
    }),
  );
});
