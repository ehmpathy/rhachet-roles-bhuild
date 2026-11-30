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
      '[case8] three texts to one seat on an unread screen: the later two name the text they wait behind',
    given: {
      entries: [
        genEntry({
          uuid: '7f3e9a02-d9b8-4e15-a6c3-71f20e4d9c05',
          way: 'out',
          status: 'QUEUED',
          reason:
            'peer screen unread: no input box it can read (a labeled box rule, or a panel over the box); upgrade its rhachet, then relaunch the clone once it is idle',
          re: null,
          what: 'split book-a-lesson into its stones',
        }),
        genEntry({
          uuid: '0c5e8f1a-41c6-4b0e-9d2a-0c5e8f1a3b77',
          way: 'out',
          status: 'QUEUED',
          reason: null,
          re: null,
          what: 'the wish is in 0.wish.md',
        }),
        genEntry({
          uuid: '20fa7ac9-4dfc-4cbc-be9f-7685b5672a14',
          way: 'out',
          status: 'QUEUED',
          reason: null,
          re: null,
          what: 'text me when it is decomposed',
        }),
      ],
      unreadable: [],
      daemon: 'LIVE' as const,
    },
    expect: {
      contains: 'QUEUED · behind 7f3e9a02',
      containsAll: [
        'QUEUED · peer screen unread',
        '0c5e8f1a → ',
        '20fa7ac9 → ',
      ],
      lacks: 'behind 0c5e8f1a',
    },
  },
  {
    description:
      '[case9] a later text read alone by its alias names the text it waits behind, and why',
    given: {
      entries: [
        genEntry({
          uuid: '0c5e8f1a-41c6-4b0e-9d2a-0c5e8f1a3b77',
          way: 'out',
          status: 'QUEUED',
          reason: null,
          re: null,
          what: 'the wish is in 0.wish.md',
        }),
      ],
      thread: [
        genEntry({
          uuid: '7f3e9a02-d9b8-4e15-a6c3-71f20e4d9c05',
          way: 'out',
          status: 'QUEUED',
          reason:
            'peer screen unread: no input box it can read (a labeled box rule, or a panel over the box); upgrade its rhachet, then relaunch the clone once it is idle',
          re: null,
          what: 'split book-a-lesson into its stones',
        }),
        genEntry({
          uuid: '0c5e8f1a-41c6-4b0e-9d2a-0c5e8f1a3b77',
          way: 'out',
          status: 'QUEUED',
          reason: null,
          re: null,
          what: 'the wish is in 0.wish.md',
        }),
      ],
      unreadable: [],
      daemon: 'LIVE' as const,
    },
    expect: {
      contains: 'QUEUED · behind 7f3e9a02 · peer screen unread: ',
      lacks: 'split book-a-lesson',
    },
  },
  {
    description:
      '[case10] the receiver reads three texts sent to it: the later two name the text they wait behind, a reply names its parent last',
    given: {
      entries: [
        genEntry({
          uuid: '7f3e9a02-d9b8-4e15-a6c3-71f20e4d9c05',
          way: 'in',
          status: 'QUEUED',
          reason:
            'peer screen unread: no input box it can read (a labeled box rule, or a panel over the box); upgrade its rhachet, then relaunch the clone once it is idle',
          re: null,
          what: 'split book-a-lesson into its stones',
        }),
        genEntry({
          uuid: '0c5e8f1a-41c6-4b0e-9d2a-0c5e8f1a3b77',
          way: 'in',
          status: 'QUEUED',
          reason: null,
          re: null,
          what: 'the wish is in 0.wish.md',
        }),
        genEntry({
          uuid: '20fa7ac9-4dfc-4cbc-be9f-7685b5672a14',
          way: 'in',
          status: 'QUEUED',
          reason: null,
          re: 'a1b2c3d4-6e0f-4b9a-8c27-5d31f90e7a46',
          what: 'text me when it is decomposed',
        }),
      ],
      unreadable: [],
      daemon: 'LIVE' as const,
    },
    expect: {
      contains: 'QUEUED · behind 7f3e9a02 · re a1b2c3d4',
      containsAll: [
        '7f3e9a02 ← ',
        'QUEUED · peer screen unread',
        '0c5e8f1a ← ',
      ],
      lacks: 'behind 0c5e8f1a',
    },
  },
];

describe('asPhoneTextGetOutput', () => {
  TEST_CASES.map((thisCase) =>
    given(thisCase.description, () => {
      when('[t0] the output is rendered', () => {
        const rendered = useThen('it renders', () => ({
          output: asPhoneTextGetOutput({
            entries: thisCase.given.entries,
            thread:
              ('thread' in thisCase.given ? thisCase.given.thread : null) ??
              thisCase.given.entries,
            unreadable: thisCase.given.unreadable,
            daemon: thisCase.given.daemon,
            self: DIRECTOR,
          }),
        }));

        then('it names the fact the reader needs', () => {
          expect(rendered.output).toContain(thisCase.expect.contains);
        });

        then('it names each fact the case lists', () => {
          (thisCase.expect.containsAll ?? []).forEach((fact) =>
            expect(rendered.output).toContain(fact),
          );
        });

        then('it names no stall that is not this clone to fix', () => {
          if (thisCase.expect.lacks)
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
