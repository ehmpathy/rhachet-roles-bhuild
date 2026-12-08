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
  stalled?: boolean;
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
    stalled: input.stalled ?? false,
  }),
});

/**
 * .what = the reason a head carries once stalled on a stale host, as the daemon writes it
 */
const REASON_STALLED =
  "withheld 10m+: peer input box reads as typed text; suspect: stale host bundle — the seat spawned before this tree's rhachet 1.54.2, so its host may run an older screen classifier; check: in tree svc-lessons.beav.feat-book-a-lesson → rhx clone get @:mechanic --what buffer; cure: a ghost or an empty box → tear the seat down and re-enroll it; a human's text → let it clear";

/**
 * .what = the reason a head carries once stalled on a current host, as the daemon writes it
 */
const REASON_STALLED_CURRENT =
  "withheld 10m+: peer input box reads as typed text; suspect: text a human left in the box, or a ghost the brain has not redrawn — the seat's host is current; check: in tree svc-lessons.beav.feat-book-a-lesson, twice a second apart (lines that grow are a human mid-type) → rhx clone get @:mechanic --what buffer; cure: a human's text → let it clear; a ghost → tear the seat down and re-enroll it";

/**
 * .what = the reason a head carries once stalled at a modal, as the daemon writes it
 */
const REASON_STALLED_MODAL =
  'withheld 10m+: peer at a modal; check: in tree svc-lessons.beav.feat-book-a-lesson → rhx clone get @:mechanic --debug; cure: an attended seat clears the modal at its tty; a detached seat has none → tear it down and re-enroll it';

/**
 * .what = the reason a head carries once stalled with a host age that could not be read
 */
const REASON_STALLED_UNREAD =
  "withheld 10m+: peer input box reads as typed text; suspect: unread — rhachet clone list failed, so stale and current can not be told apart; read the seat's spawn time by hand: rhx clone list; check: in tree svc-lessons.beav.feat-book-a-lesson → rhx clone get @:mechanic --what buffer; cure: a ghost or an empty box → tear the seat down and re-enroll it; a human's text → let it clear";

/**
 * .what = the reason on a text stalled at this reader's own seat, as the daemon writes it
 * .why = the check and cure always name the seat that withheld the text; on an inbound copy, that is the reader
 */
const REASON_STALLED_OF_READER =
  "withheld 10m+: peer input box reads as typed text; suspect: stale host bundle — the seat spawned before this tree's rhachet 1.54.2, so its host may run an older screen classifier; check: in tree notebook → rhx clone get @:director --what buffer; cure: a ghost or an empty box → tear the seat down and re-enroll it; a human's text → let it clear";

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
      '[case8] a stalled head, and a text that waits behind it (vision §1)',
    given: {
      entries: [
        genEntry({
          uuid: '0c5e8f1a-41c6-4b0e-9d2a-0c5e8f1a3b77',
          way: 'out',
          status: 'QUEUED',
          reason: REASON_STALLED,
          re: null,
          what: 'text me when green',
          stalled: true,
        }),
        genEntry({
          uuid: '3d9b41e7-41c6-4b0e-9d2a-0c5e8f1a3b77',
          way: 'out',
          status: 'QUEUED',
          reason: 'behind 0c5e8f1a',
          re: null,
          what: 'the lesson calendar api is live in prep',
          stalled: true,
        }),
      ],
      unreadable: [],
      daemon: 'LIVE' as const,
    },
    expect: {
      contains: 'STALLED · withheld 10m+: peer input box reads as typed text\n',
      lacks: 'QUEUED',
    },
  },
  {
    description:
      "[case9] the receiver's own thread, with a stalled text sent to it (vision §6)",
    given: {
      entries: [
        genEntry({
          uuid: '0c5e8f1a-41c6-4b0e-9d2a-0c5e8f1a3b77',
          way: 'in',
          status: 'QUEUED',
          reason: REASON_STALLED_OF_READER,
          re: null,
          what: 'text me when green',
          stalled: true,
        }),
      ],
      unreadable: [],
      daemon: 'LIVE' as const,
    },
    expect: {
      // the check names the reader's own seat, never the sender's
      contains: 'check: in tree notebook → rhx clone get @:director',
      lacks: '@:mechanic',
    },
  },
  {
    description: '[case10] a stalled text whose reason is absent',
    given: {
      entries: [
        genEntry({
          uuid: '0c5e8f1a-41c6-4b0e-9d2a-0c5e8f1a3b77',
          way: 'out',
          status: 'QUEUED',
          reason: null,
          re: null,
          what: 'text me when green',
          stalled: true,
        }),
      ],
      unreadable: [],
      daemon: 'LIVE' as const,
    },
    expect: {
      contains: 'STALLED\n',
      lacks: 'QUEUED',
    },
  },
  {
    description:
      '[case11] a stalled text sent to this clone, and no daemon live to retry it',
    given: {
      entries: [
        genEntry({
          uuid: '0c5e8f1a-41c6-4b0e-9d2a-0c5e8f1a3b77',
          way: 'in',
          status: 'QUEUED',
          reason: REASON_STALLED_OF_READER,
          re: null,
          what: 'text me when green',
          stalled: true,
        }),
        genEntry({
          uuid: '3d9b41e7-41c6-4b0e-9d2a-0c5e8f1a3b77',
          way: 'in',
          status: 'QUEUED',
          reason: 'behind 0c5e8f1a',
          re: null,
          what: 'the lesson calendar api is live in prep',
          stalled: true,
        }),
      ],
      unreadable: [],
      daemon: 'DOWN' as const,
    },
    expect: {
      // a stall is retried only by a live daemon, so the start hint stays beside the mark
      contains: 'start it: rhx phone.daemon set',
      lacks: 'QUEUED',
    },
  },
  {
    description:
      '[case12] a stalled head on a current host: a human or a ghost is the suspect',
    given: {
      entries: [
        genEntry({
          uuid: '0c5e8f1a-41c6-4b0e-9d2a-0c5e8f1a3b77',
          way: 'out',
          status: 'QUEUED',
          reason: REASON_STALLED_CURRENT,
          re: null,
          what: 'text me when green',
          stalled: true,
        }),
      ],
      unreadable: [],
      daemon: 'LIVE' as const,
    },
    expect: {
      contains: '├─ suspect: text a human left in the box',
      lacks: 'QUEUED',
    },
  },
  {
    description:
      '[case13] a stalled head at a modal: no suspect, the check reads the screen',
    given: {
      entries: [
        genEntry({
          uuid: '0c5e8f1a-41c6-4b0e-9d2a-0c5e8f1a3b77',
          way: 'out',
          status: 'QUEUED',
          reason: REASON_STALLED_MODAL,
          re: null,
          what: 'text me when green',
          stalled: true,
        }),
      ],
      unreadable: [],
      daemon: 'LIVE' as const,
    },
    expect: {
      contains: '--debug',
      lacks: 'suspect:',
    },
  },
  {
    description:
      '[case14] a stalled head whose host age was not read: the suspect reads unread',
    given: {
      entries: [
        genEntry({
          uuid: '0c5e8f1a-41c6-4b0e-9d2a-0c5e8f1a3b77',
          way: 'out',
          status: 'QUEUED',
          reason: REASON_STALLED_UNREAD,
          re: null,
          what: 'text me when green',
          stalled: true,
        }),
      ],
      unreadable: [],
      daemon: 'LIVE' as const,
    },
    expect: {
      contains: '├─ suspect: unread — rhachet clone list failed',
      lacks: 'QUEUED',
    },
  },
];

describe('asPhoneTextGetOutput', () => {
  TEST_CASES.map((thisCase) =>
    given(thisCase.description, () => {
      when('[t0] the output is rendered', () => {
        const rendered = useThen('it renders', () => ({
          output: asPhoneTextGetOutput({ ...thisCase.given, self: DIRECTOR }),
        }));

        then('it names the fact the reader needs', () => {
          expect(rendered.output).toContain(thisCase.expect.contains);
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
