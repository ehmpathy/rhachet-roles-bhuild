import { given, then, when } from 'test-fns';

import type { PhoneMailboxEntry } from '@src/access/daos/daoPhoneMailbox';
import { PhoneTextRecord } from '@src/domain.objects/phone/PhoneTextRecord';

import { asPhoneStopLedgerKeys } from './asPhoneStopLedgerKeys';
import { asPhoneStopNoticeFresh } from './asPhoneStopNoticeFresh';

const genEntry = (input: { uuid: string }): PhoneMailboxEntry => ({
  path: `/mailbox/text.${input.uuid}.in.json`,
  record: new PhoneTextRecord({
    uuid: input.uuid,
    way: 'in',
    group: null,
    re: null,
    from: 'phone://grove=bert-laptop/tree=notebook/clone=director',
    to: 'phone://grove=bert-laptop/tree=svc-lessons/clone=mechanic',
    what: 'how is book-a-lesson?',
    status: 'QUEUED',
    reason: null,
  }),
});

const UNREADABLE_SEAT = {
  path: '/mailbox/clone=foreman/text.0004.in.json',
  reason: 'unknown shape',
  way: 'in' as const,
};
const SEATS = [
  {
    clone: 'mechanic',
    dir: '/mailbox/clone=mechanic',
    entries: [genEntry({ uuid: 'a' }), genEntry({ uuid: 'b' })],
    unreadable: [],
  },
  {
    clone: 'foreman',
    dir: '/mailbox/clone=foreman',
    entries: [],
    unreadable: [UNREADABLE_SEAT],
  },
];
const UNREADABLE = [
  { path: '/mailbox/text.0009.in.json', reason: 'unknown shape' },
];

describe('asPhoneStopNoticeFresh', () => {
  given('[case1] a first stop this session', () => {
    when('[t0] none named yet', () => {
      then('all is fresh, and its keys name each item once', () => {
        const fresh = asPhoneStopNoticeFresh({
          seats: SEATS,
          unreadable: UNREADABLE,
          reason: 'roster-slow',
          named: [],
          isStopAgain: false,
        });
        expect(fresh.seats).toEqual(SEATS);
        expect(fresh.unreadable).toEqual(UNREADABLE);
        expect(
          asPhoneStopLedgerKeys({ ...fresh, reason: 'roster-slow' }),
        ).toEqual([
          'a:roster-slow',
          'b:roster-slow',
          '/mailbox/clone=foreman/text.0004.in.json:unreadable',
          '/mailbox/text.0009.in.json:unreadable',
        ]);
      });
    });
  });

  given('[case2] a later stop, some items already named', () => {
    when('[t0] the same reason stands', () => {
      then(
        'only the new text is fresh; a seat with naught fresh drops out',
        () => {
          const fresh = asPhoneStopNoticeFresh({
            seats: SEATS,
            unreadable: UNREADABLE,
            reason: 'roster-slow',
            named: [
              'a:roster-slow',
              '/mailbox/clone=foreman/text.0004.in.json:unreadable',
              '/mailbox/text.0009.in.json:unreadable',
            ],
            isStopAgain: false,
          });
          expect(fresh.seats).toEqual([
            { ...SEATS[0]!, entries: [SEATS[0]!.entries[1]] },
          ]);
          expect(fresh.unreadable).toEqual([]);
          expect(
            asPhoneStopLedgerKeys({ ...fresh, reason: 'roster-slow' }),
          ).toEqual(['b:roster-slow']);
        },
      );
    });
    when('[t1] a new reason stands', () => {
      then(
        'a text named before speaks again; an unreadable record does not',
        () => {
          const fresh = asPhoneStopNoticeFresh({
            seats: SEATS,
            unreadable: [],
            reason: 'roster-failed',
            named: [
              'a:roster-slow',
              'b:roster-slow',
              '/mailbox/clone=foreman/text.0004.in.json:unreadable',
            ],
            isStopAgain: false,
          });
          expect(
            asPhoneStopLedgerKeys({ ...fresh, reason: 'roster-failed' }),
          ).toEqual(['a:roster-failed', 'b:roster-failed']);
        },
      );
    });
  });

  given('[case3] a stop claude already blocked once', () => {
    when('[t0] texts wait', () => {
      then('it names no why-not at all', () => {
        const fresh = asPhoneStopNoticeFresh({
          seats: SEATS,
          unreadable: UNREADABLE,
          reason: 'roster-slow',
          named: [],
          isStopAgain: true,
        });
        expect(fresh).toEqual({ seats: [], unreadable: [] });
      });
    });
  });
});
