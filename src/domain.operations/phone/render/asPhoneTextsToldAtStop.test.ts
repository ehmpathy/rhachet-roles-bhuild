import { given, then, when } from 'test-fns';

import type { PhoneMailboxEntry } from '@src/access/daos/daoPhoneMailbox';
import { PhoneTextRecord } from '@src/domain.objects/phone/PhoneTextRecord';

import { asPhoneTextsToldAtStop } from './asPhoneTextsToldAtStop';

const TREE = '/git/svc-lessons.beav.feat-book-a-lesson';
const SELF =
  'phone://grove=bert-laptop/tree=svc-lessons.beav.feat-book-a-lesson/clone=mechanic';

const genEntry = (input: {
  uuid: string;
  from: string;
  what: string;
}): PhoneMailboxEntry => ({
  path: `${TREE}/mailbox/text.${input.uuid.slice(0, 4)}.in.json`,
  record: new PhoneTextRecord({
    uuid: input.uuid,
    way: 'in',
    group: null,
    re: null,
    from: `phone://grove=bert-laptop/tree=notebook/clone=${input.from}`,
    to: SELF,
    what: input.what,
    status: 'QUEUED',
    reason: null,
  }),
});

const TEXT_A = genEntry({
  uuid: '7f3e9a02-d9b8-4e15-a6c3-71f20e4d9c05',
  from: 'director',
  what: 'how is book-a-lesson?',
});
const TEXT_B = genEntry({
  uuid: '2b8c4d11-0000-4e15-a6c3-71f20e4d9c05',
  from: 'director',
  what: 'and the reminder email?\nsend it at 6am',
});
const TEXT_C = genEntry({
  uuid: '9d0e5f33-0000-4e15-a6c3-71f20e4d9c05',
  from: 'foreman',
  what: 'tide chart is in',
});
const TEXT_D = genEntry({
  uuid: '4a1c7e55-0000-4e15-a6c3-71f20e4d9c05',
  from: 'foreman',
  what: 'wetsuit count is low',
});
const UNREADABLE = {
  path: `${TREE}/mailbox/text.0009.in.json`,
  reason: 'phone text record has an unknown shape',
};

describe('asPhoneTextsToldAtStop', () => {
  given('[case1] one text told, daemon live', () => {
    when('[t0] rendered', () => {
      const out = asPhoneTextsToldAtStop({
        told: [TEXT_A],
        inflight: [],
        faulted: [],
        unsettled: [],
        unreadable: [],
        self: SELF,
        daemon: 'LIVE',
      });
      then('the header says queued, told at your stop', () => {
        expect(out).toContain('🦫📬 1 text was queued for you');
        expect(out).toContain('told at your stop');
        expect(out).not.toContain('unsaid here');
        expect(out).toMatchSnapshot();
      });
    });
  });

  given(
    '[case2] one told, one in flight, one unreadable, one maybe said, one unsettled',
    () => {
      when('[t0] rendered, daemon down', () => {
        const out = asPhoneTextsToldAtStop({
          told: [TEXT_A],
          inflight: [TEXT_C],
          faulted: [TEXT_B],
          unsettled: [{ entry: TEXT_D, line: 'EIO: i/o error, write' }],
          unreadable: [UNREADABLE],
          self: SELF,
          daemon: 'DOWN',
        });
        then('the header counts all five, and names how many were told', () => {
          expect(out).toContain('🦫📬 5 texts were queued for you');
          expect(out).toContain('), 1 told at your stop');
        });
        then('each text not told is named with why', () => {
          expect(out).toContain('💧 unsaid here, 4 texts');
          expect(out).toContain(
            'the stop could not settle it (EIO: i/o error, write); it stays queued',
          );
          expect(out).toContain('in flight via your daemon');
          expect(out).toContain('cannot read it');
          expect(out).toContain('may have reached you already');
          expect(out).toContain(
            'the words: and the reminder email? ⏎ send it at 6am',
          );
          expect(out).toContain('rhx phone.daemon set');
          expect(out).toMatchSnapshot();
        });
      });
    },
  );

  given('[case3] no text told, one unreadable', () => {
    when('[t0] rendered', () => {
      const out = asPhoneTextsToldAtStop({
        told: [],
        inflight: [],
        faulted: [],
        unsettled: [],
        unreadable: [UNREADABLE],
        self: SELF,
        daemon: 'LIVE',
      });
      then('the header says unsaid at your stop', () => {
        expect(out).toContain('1 text was queued for you');
        expect(out).toContain('unsaid at your stop');
        expect(out).toMatchSnapshot();
      });
    });
  });
});
