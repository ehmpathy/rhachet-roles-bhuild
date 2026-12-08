import { given, then, when } from 'test-fns';

import type { PhoneMailboxEntry } from '@src/access/daos/daoPhoneMailbox';
import { PhoneAddress } from '@src/domain.objects/phone/PhoneAddress';
import { PhoneSelf } from '@src/domain.objects/phone/PhoneSelf';
import { PhoneTextRecord } from '@src/domain.objects/phone/PhoneTextRecord';
import type { PhoneTreeClone } from '@src/domain.objects/phone/PhoneTreeClone';

import type { PhoneSelfAtStop } from '../self/getOnePhoneSelfAtStop';
import { asPhoneSeatsUnsaidAtStop } from './asPhoneSeatsUnsaidAtStop';

const TREE = '/git/svc-lessons.beav.feat-book-a-lesson';
const SERIAL_SLUGLESS = '4c1e8b27-0000-4000-8000-000000000001';
const SERIAL_FOREMAN = '9a2d7c11-0000-4000-8000-000000000002';

const genEntry = (input: { uuid: string }): PhoneMailboxEntry => ({
  path: '/mailbox/text.0001.in.json',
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

const SEATS = [
  { clone: 'mechanic', entries: [genEntry({ uuid: 'a' })] },
  { clone: 'foreman', entries: [genEntry({ uuid: 'b' })] },
  { clone: SERIAL_SLUGLESS, entries: [genEntry({ uuid: 'c' })] },
];

const genSelf = (input: { clone: string; serial: string }): PhoneSelf =>
  new PhoneSelf({
    serial: input.serial,
    treeDir: TREE,
    address: new PhoneAddress({
      grove: 'bert-laptop',
      tree: 'svc-lessons.beav.feat-book-a-lesson',
      clone: input.clone,
    }),
  });

const ROSTER: PhoneTreeClone[] = [
  { serial: SERIAL_SLUGLESS, slug: null, reachState: 'LIVE', spawnedAt: null },
  {
    serial: SERIAL_FOREMAN,
    slug: 'foreman',
    reachState: 'LIVE',
    spawnedAt: null,
  },
];

const asClones = (seats: { clone: string }[]): string[] =>
  Array.from(seats, (one) => one.clone);

describe('asPhoneSeatsUnsaidAtStop', () => {
  given('[case1] a named seat', () => {
    const seat: PhoneSelfAtStop = {
      kind: 'named',
      self: genSelf({ clone: 'foreman', serial: SERIAL_FOREMAN }),
      roster: ROSTER,
    };
    when('[t0] seats wait', () => {
      then('it names none, since each live seat tells its own', () => {
        expect(asPhoneSeatsUnsaidAtStop({ seats: SEATS, seat })).toEqual([]);
      });
    });
  });

  given('[case2] an unnamed seat with no roster', () => {
    const seat: PhoneSelfAtStop = {
      kind: 'unnamed',
      why: {
        kind: 'roster-slow',
        serial: 'ffffffff-0000',
        timeout: { seconds: 20 },
      },
      roster: null,
    };
    when('[t0] seats wait', () => {
      then('it names every seat', () => {
        expect(asPhoneSeatsUnsaidAtStop({ seats: SEATS, seat })).toEqual(SEATS);
      });
    });
  });

  given('[case3] a slugless seat, foreman live', () => {
    const seat: PhoneSelfAtStop = {
      kind: 'slugless',
      self: genSelf({ clone: SERIAL_SLUGLESS, serial: SERIAL_SLUGLESS }),
      roster: ROSTER,
      spawnedAt: null,
    };
    when('[t0] seats wait', () => {
      then('it names only the seat no live clone owns', () => {
        expect(
          asClones(asPhoneSeatsUnsaidAtStop({ seats: SEATS, seat })),
        ).toEqual(['mechanic']);
      });
    });
  });

  given('[case4] an absent seat, foreman dead', () => {
    const seat: PhoneSelfAtStop = {
      kind: 'unnamed',
      why: { kind: 'absent', serial: 'ffffffff-0000' },
      roster: [ROSTER[0]!, { ...ROSTER[1]!, reachState: 'DEAD' }],
    };
    when('[t0] seats wait', () => {
      then('a dead clone owns no seat', () => {
        expect(
          asClones(asPhoneSeatsUnsaidAtStop({ seats: SEATS, seat })),
        ).toEqual(['mechanic', 'foreman']);
      });
    });
  });
});
