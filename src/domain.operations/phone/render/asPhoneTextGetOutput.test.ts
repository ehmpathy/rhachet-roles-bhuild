import { given, then, useThen, when } from 'test-fns';

import type { PhoneMailboxEntry } from '@src/access/daos/daoPhoneMailbox';
import { PhoneTextRecord } from '@src/domain.objects/phone/PhoneTextRecord';
import type { PhoneTextStatus } from '@src/domain.objects/phone/PhoneTextStatus';

import { asPhoneTextGetOutput } from './asPhoneTextGetOutput';

const DIRECTOR = 'phone://grove=bert-laptop/tree=notebook/clone=director';
const MECHANIC =
  'phone://grove=bert-laptop/tree=svc-lessons.beav.feat-book-a-lesson/clone=mechanic';

/**
 * .what = one entry of the director's thread
 */
const genEntry = (input: {
  uuid: string;
  way: 'out' | 'in';
  status: PhoneTextStatus;
  reason: string | null;
  re: string | null;
  what: string;
}): PhoneMailboxEntry => ({
  path: `/mailbox/text.0001.${input.way}.json`,
  record: new PhoneTextRecord({
    uuid: input.uuid,
    way: input.way,
    group: null,
    re: input.re,
    from: input.way === 'out' ? DIRECTOR : MECHANIC,
    to: input.way === 'out' ? MECHANIC : DIRECTOR,
    what: input.what,
    status: input.status,
    reason: input.reason,
  }),
});

/**
 * .what = a text the director sent to a laptop seat, spooled here until pop-os pulls it
 */
const genEntrySpooled = (): PhoneMailboxEntry => {
  const entry = genEntry({
    uuid: '0c5e8f1a-41c6-4b0e-9d2a-0c5e8f1a3b77',
    way: 'out',
    status: 'QUEUED',
    reason: 'spooled for pop-os',
    re: null,
    what: 'text me once the pr is green',
  });
  return {
    ...entry,
    record: new PhoneTextRecord({
      ...entry.record,
      to: 'phone://grove=pop-os/tree=notebook/clone=director',
    }),
  };
};

const TEST_CASES = [
  {
    description: '[case1] an empty thread',
    given: { entries: [], unreadable: [], daemon: 'LIVE' as const },
    expect: { contains: '(no texts yet)' },
  },
  {
    description: '[case5] one text, and one record a newer writer left',
    given: {
      entries: [
        genEntry({
          uuid: '7f3e9a02-d9b8-4e15-a6c3-71f20e4d9c05',
          way: 'out',
          status: 'DELIVERED',
          reason: null,
          re: null,
          what: 'where is book-a-lesson?',
        }),
      ],
      unreadable: [
        {
          path: '/mailbox/text.0002.in.json',
          reason: 'phone text record has an unknown shape',
        },
      ],
      daemon: 'LIVE' as const,
    },
    expect: { contains: '1 unreadable, skipped' },
  },
  {
    description: '[case6] no text it can read, one record it can not',
    given: {
      entries: [],
      unreadable: [
        {
          path: '/mailbox/text.0001.in.json',
          reason: 'phone text record is not json',
        },
      ],
      daemon: 'LIVE' as const,
    },
    expect: { contains: 'text.0001.in.json: phone text record is not json' },
  },
  {
    description: '[case2] one text, said',
    given: {
      entries: [
        genEntry({
          uuid: '7f3e9a02-d9b8-4e15-a6c3-71f20e4d9c05',
          way: 'out',
          status: 'DELIVERED',
          reason: null,
          re: null,
          what: 'where is book-a-lesson?',
        }),
      ],
      unreadable: [],
      daemon: 'DOWN' as const,
    },
    expect: { contains: 'DELIVERED' },
  },
  {
    description:
      '[case3] a full thread: said, a reply, one that waits, one refused',
    given: {
      entries: [
        genEntry({
          uuid: '7f3e9a02-d9b8-4e15-a6c3-71f20e4d9c05',
          way: 'out',
          status: 'DELIVERED',
          reason: null,
          re: null,
          what: 'where is book-a-lesson?\nblocked on aught?',
        }),
        genEntry({
          uuid: 'a1b2c3d4-6e0f-4b9a-8c27-5d31f90e7a46',
          way: 'in',
          status: 'DELIVERED',
          reason: null,
          re: '7f3e9a02-d9b8-4e15-a6c3-71f20e4d9c05',
          what: 'pr open; awaits ci',
        }),
        genEntry({
          uuid: '0c5e8f1a-41c6-4b0e-9d2a-0c5e8f1a3b77',
          way: 'out',
          status: 'QUEUED',
          reason: 'peer at a modal',
          re: null,
          what: 'text me when green',
        }),
        genEntry({
          uuid: '20fa7ac9-4dfc-4cbc-be9f-7685b5672a14',
          way: 'out',
          status: 'REFUSED',
          reason: 'no clone mechanic in that tree',
          re: null,
          what: 'hello?',
        }),
      ],
      unreadable: [],
      daemon: 'LIVE' as const,
    },
    expect: { contains: 'QUEUED · peer at a modal' },
  },
  {
    description:
      '[case4] a QUEUED text held for this clone, and no daemon live to say it',
    given: {
      entries: [
        genEntry({
          uuid: '0c5e8f1a-41c6-4b0e-9d2a-0c5e8f1a3b77',
          way: 'in',
          status: 'QUEUED',
          reason: null,
          re: null,
          what: 'text me when green',
        }),
      ],
      unreadable: [],
      daemon: 'DOWN' as const,
    },
    expect: { contains: 'start it: rhx phone.daemon set' },
  },
  {
    description:
      '[case7] a QUEUED text this clone sent, and no daemon in its own tree',
    given: {
      entries: [
        genEntry({
          uuid: '0c5e8f1a-41c6-4b0e-9d2a-0c5e8f1a3b77',
          way: 'out',
          status: 'QUEUED',
          reason: null,
          re: null,
          what: 'text me when green',
        }),
      ],
      unreadable: [],
      daemon: 'DOWN' as const,
    },
    expect: {
      contains: 'QUEUED',
      lacks: 'daemon: DOWN',
    },
  },
  {
    description:
      '[case8] a text spooled for a laptop, whose last pull was moments ago (case=4)',
    given: {
      entries: [genEntrySpooled()],
      unreadable: [],
      daemon: 'LIVE' as const,
      reachAges: { 'pop-os': 9 },
    },
    expect: {
      contains: 'pop-os last reached this grove 9s ago',
      lacks: 'rhx phone.daemon set',
    },
  },
  {
    description:
      '[case8b] [i014] a spooled text the laptop took 40s ago, before its mirror lands',
    given: {
      entries: [genEntrySpooled()],
      unreadable: [],
      daemon: 'LIVE' as const,
      reachAges: { 'pop-os': 9 },
      receipts: {
        '0c5e8f1a-41c6-4b0e-9d2a-0c5e8f1a3b77': {
          takenBy: 'pop-os',
          seconds: 40,
          answer: 'KEPT' as const,
          reason: null,
        },
      },
    },
    expect: {
      contains: 'QUEUED · taken by pop-os 40s ago',
      lacks: 'last reached this grove',
    },
  },
  {
    description:
      '[case8c] [i014] a spooled text the laptop refused 40s ago, before its mirror lands',
    given: {
      entries: [genEntrySpooled()],
      unreadable: [],
      daemon: 'LIVE' as const,
      reachAges: { 'pop-os': 9 },
      receipts: {
        '0c5e8f1a-41c6-4b0e-9d2a-0c5e8f1a3b77': {
          takenBy: 'pop-os',
          seconds: 40,
          answer: 'REFUSED' as const,
          reason: 'no clone answers to @:director in that tree',
        },
      },
    },
    expect: {
      contains:
        'QUEUED · refused by pop-os 40s ago: no clone answers to @:director in that tree',
      lacks: 'spooled for pop-os',
    },
  },
  {
    description:
      '[case8d] [i014] a spooled text taken, whose receipt this grove can not read',
    given: {
      entries: [genEntrySpooled()],
      unreadable: [],
      daemon: 'LIVE' as const,
      reachAges: { 'pop-os': 9 },
      receipts: {
        '0c5e8f1a-41c6-4b0e-9d2a-0c5e8f1a3b77': {
          takenBy: 'pop-os',
          answer: 'UNREADABLE' as const,
          cause: 'phone spool receipt has an unknown shape',
        },
      },
    },
    expect: {
      contains:
        'QUEUED · taken by pop-os; this grove can not read its receipt: phone spool receipt has an unknown shape; to read it: rhx set.package.upgrade rhachet-roles-bhuild',
      lacks: 'last reached this grove',
    },
  },
  {
    description:
      '[case8e] a spooled text a reader offered, whose laptop has not answered (r10 n3)',
    given: {
      entries: [genEntrySpooled()],
      unreadable: [],
      daemon: 'LIVE' as const,
      reachAges: { 'pop-os': 9 },
      receipts: {
        '0c5e8f1a-41c6-4b0e-9d2a-0c5e8f1a3b77': {
          answer: 'OFFERED' as const,
          offeredTo: 'pop-os',
        },
      },
    },
    expect: {
      contains:
        'QUEUED · offered to pop-os, which has not answered yet; no longer withdrawable',
      lacks: 'spooled for pop-os',
    },
  },
  {
    description:
      '[case9] a text spooled for a laptop that has gone quiet (case=4, E4)',
    given: {
      entries: [genEntrySpooled()],
      unreadable: [],
      daemon: 'LIVE' as const,
      reachAges: { 'pop-os': 2 * 3600 + 120 },
    },
    expect: {
      contains:
        'pop-os last reached this grove 2h ago; if it stays away, on pop-os: rhx phone.daemon set',
    },
  },
  {
    description: '[case10] a text spooled for a laptop with no pull on record',
    given: {
      entries: [genEntrySpooled()],
      unreadable: [],
      daemon: 'LIVE' as const,
      reachAges: { 'pop-os': null },
    },
    expect: {
      contains:
        'pop-os has never reached this grove; on pop-os: rhx phone.daemon set',
    },
  },
  {
    description:
      '[case11] a text FAULTED at a grove link that timed out (E21), read in the thread',
    given: {
      entries: [
        genEntry({
          uuid: '1d6f9a2b-52d7-4c1f-8e3b-1d6f9a2b4c88',
          way: 'out',
          status: 'FAULTED',
          reason:
            'ssh: connect to host grove-sandpine-v20260901 port 22: Connection timed out; is grove-sandpine-v20260901 on the tailnet? tailscale ping grove-sandpine-v20260901; a laptop that takes no ssh reaches this grove by its own exchange instead',
          re: null,
          what: 'is the lesson booked?',
        }),
      ],
      unreadable: [],
      daemon: 'LIVE' as const,
    },
    expect: {
      contains:
        'is grove-sandpine-v20260901 on the tailnet? tailscale ping grove-sandpine-v20260901',
    },
  },
  {
    description:
      '[case12] a text REFUSED by a grove whose tree has no phone inbox (E20), read in the thread',
    given: {
      entries: [
        genEntry({
          uuid: '2e70ab3c-63e8-4d20-9f4c-2e70ab3c5d99',
          way: 'out',
          status: 'REFUSED',
          reason:
            'svc-lessons.beav.feat-book-a-lesson on grove-sandpine-v20260901 has no phone inbox (rhachet-roles-bhuild 0.24.0); upgrade it there: rhx set.package.upgrade rhachet-roles-bhuild',
          re: null,
          what: 'is the lesson booked?',
        }),
      ],
      unreadable: [],
      daemon: 'LIVE' as const,
    },
    expect: {
      contains: 'has no phone inbox (rhachet-roles-bhuild 0.24.0)',
    },
  },
];

describe('asPhoneTextGetOutput', () => {
  TEST_CASES.map((thisCase) =>
    given(thisCase.description, () => {
      when('[t0] the output is rendered', () => {
        const rendered = useThen('it renders', () => ({
          output: asPhoneTextGetOutput({
            reachAges: {},
            receipts: {},
            ...thisCase.given,
            self: DIRECTOR,
          }),
        }));

        then('it names the fact the reader needs', () => {
          expect(rendered.output).toContain(thisCase.expect.contains);
        });

        // a case that names a stall that is not this clone's to fix owes the absence of it
        if (thisCase.expect.lacks)
          then('it names no stall that is not this clone to fix', () => {
            expect(rendered.output).not.toContain(thisCase.expect.lacks);
          });

        then('it names whose thread it shows', () => {
          expect(rendered.output).toContain(`you: ${DIRECTOR}`);
        });

        then('it matches the snapshot', () => {
          expect(rendered.output).toMatchSnapshot();
        });
      });
    }),
  );
});
