import { asIsoTimeStamp } from 'iso-time';
import { given, then, when } from 'test-fns';

import type { PhoneMailboxEntry } from '@src/access/daos/daoPhoneMailbox';
import { PhoneTextRecord } from '@src/domain.objects/phone/PhoneTextRecord';

import { asPhoneTextsUnsaidAtStop } from './asPhoneTextsUnsaidAtStop';

const TREE = '/git/svc-lessons.beav.feat-book-a-lesson';
const CACHE = `${TREE}/.agent/.cache/repo=bhuild/role=dispatcher/skill=phone.text`;
const SERIAL = '4c1e8b27-6a0f-4e15-a6c3-71f20e4d9c05';

const genEntry = (input: {
  uuid: string;
  from: string;
  what: string;
}): PhoneMailboxEntry => ({
  path: `${CACHE}/clone=mechanic/text.${input.uuid.slice(0, 4)}.in.json`,
  record: new PhoneTextRecord({
    uuid: input.uuid,
    way: 'in',
    group: null,
    re: null,
    from: `phone://grove=bert-laptop/tree=notebook/clone=${input.from}`,
    to: 'phone://grove=bert-laptop/tree=svc-lessons.beav.feat-book-a-lesson/clone=mechanic',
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
  what: 'and the reminder email?',
});
const TEXT_C = genEntry({
  uuid: '9d0e5f33-0000-4e15-a6c3-71f20e4d9c05',
  from: 'foreman',
  what: 'tide chart is in',
});

const genSeat = (input: {
  clone: string;
  entries: PhoneMailboxEntry[];
  unreadable?: { path: string; reason: string; way: 'in' | 'out' }[];
}) => ({
  clone: input.clone,
  dir: `${CACHE}/clone=${input.clone}`,
  entries: input.entries,
  unreadable: input.unreadable ?? [],
});

const SEATS = [
  genSeat({ clone: 'mechanic', entries: [TEXT_A, TEXT_B, TEXT_C] }),
  genSeat({ clone: 'foreman', entries: [TEXT_A] }),
];
const DIR_YOURS = `${CACHE}/clone=<your seat>`;
const YOU = `phone://grove=bert-laptop/tree=svc-lessons.beav.feat-book-a-lesson/clone=${SERIAL}`;

describe('asPhoneTextsUnsaidAtStop', () => {
  given(
    '[case1] the current bundle, a roster that outlasts its deadline',
    () => {
      when('[t0] rendered', () => {
        const out = asPhoneTextsUnsaidAtStop({
          why: {
            kind: 'roster-slow',
            serial: SERIAL,
            timeout: { seconds: 20 },
          },
          treeDir: TREE,
          seats: SEATS,
          isOrphan: false,
          dirYours: DIR_YOURS,
        });
        then(
          'it names the count, the why, the serial, the seats, and the read path',
          () => {
            expect(out).toContain('🦫📬 4 texts wait in this tree');
            expect(out).toContain('gave up after 20s');
            expect(out).toContain('you: serial 4c1e8b27, seat unknown');
            expect(out).toContain(
              'mechanic: 3, from director (2), foreman (1)',
            );
            expect(out).toContain(`${DIR_YOURS}/`);
            expect(out).not.toContain('clone=mechanic/'); // a tree-wide count names seats, not dirs
            expect(out).not.toContain('how is book-a-lesson'); // counts, never words
            expect(out).toMatchSnapshot();
          },
        );
      });
    },
  );

  given('[case2] the current bundle, a roster read that fails', () => {
    when('[t0] rendered', () => {
      const out = asPhoneTextsUnsaidAtStop({
        why: {
          kind: 'roster-failed',
          serial: SERIAL,
          line: 'rhachet clone list failed (exit 1: EACCES)',
        },
        treeDir: TREE,
        seats: SEATS,
        isOrphan: false,
        dirYours: DIR_YOURS,
      });
      then('the why carries the fault line, and the serial', () => {
        expect(out).toContain(
          'why: rhachet clone list failed (exit 1: EACCES)',
        );
        expect(out).toContain('you: serial 4c1e8b27, seat unknown');
        expect(out).toMatchSnapshot();
      });
    });
  });

  given('[case3] a slugless seat whose clone predates the bundle', () => {
    when('[t0] rendered', () => {
      const out = asPhoneTextsUnsaidAtStop({
        why: {
          kind: 'slugless',
          you: YOU,
          stale: {
            spawnedAt: asIsoTimeStamp('2026-11-20T10:00:00.000Z'),
            bundle: {
              path: 'node_modules/rhachet/bin/clone.bc',
              changedAt: asIsoTimeStamp('2026-11-28T10:00:00.000Z'),
            },
          },
        },
        treeDir: TREE,
        seats: [genSeat({ clone: 'mechanic', entries: [TEXT_A, TEXT_B] })],
        isOrphan: true,
        dirYours: DIR_YOURS,
      });
      then(
        'it names the stale bundle, the seat dir, and the relaunch cure',
        () => {
          expect(out).toContain('2 texts wait at a seat no live clone owns');
          expect(out).toContain(
            "your clone predates this tree's rhachet bundle, so it may run older code",
          );
          expect(out).toContain('spawned: 2026-11-20');
          expect(out).toContain('bundle: 2026-11-28');
          expect(out).toContain(`${CACHE}/clone=mechanic/`);
          expect(out).toContain('so the next stop tells both texts');
          expect(out).toContain('rhx enroll claude --as @:mechanic');
          expect(out).toMatchSnapshot();
        },
      );
    });
  });

  given('[case4] a slugless seat on the current bundle', () => {
    when('[t0] rendered, two seats wait', () => {
      const out = asPhoneTextsUnsaidAtStop({
        why: { kind: 'slugless', you: YOU, stale: null },
        treeDir: TREE,
        seats: SEATS,
        isOrphan: true,
        dirYours: DIR_YOURS,
      });
      then('it claims no stale bundle', () => {
        expect(out).toContain('at 2 seats no live clone owns');
        expect(out).not.toContain('predate');
        expect(out).toContain('rhx enroll claude --as @:<slug>');
        expect(out).toContain('tells the texts of the seat it claims');
        expect(out).not.toContain('tells all 4'); // one relaunch claims one seat, never two
        expect(out).toMatchSnapshot();
      });
    });

    when('[t1] rendered, one text waits', () => {
      const out = asPhoneTextsUnsaidAtStop({
        why: { kind: 'slugless', you: YOU, stale: null },
        treeDir: TREE,
        seats: [genSeat({ clone: 'mechanic', entries: [TEXT_A] })],
        isOrphan: true,
        dirYours: DIR_YOURS,
      });
      then('the cure reads in the singular', () => {
        expect(out).toContain('1 text waits at a seat no live clone owns');
        expect(out).toContain('so the next stop tells it');
        expect(out).not.toContain('tells all 1');
      });
    });
  });

  given('[case5] a shell with no serial', () => {
    when('[t0] rendered', () => {
      const out = asPhoneTextsUnsaidAtStop({
        why: { kind: 'no-serial' },
        treeDir: TREE,
        seats: SEATS,
        isOrphan: false,
        dirYours: DIR_YOURS,
      });
      then('it names the absent serial', () => {
        expect(out).toContain('no RHACHET_CLONE_SERIAL');
        expect(out).toMatchSnapshot();
      });
    });
  });

  given('[case6] a serial the roster does not name', () => {
    when('[t0] rendered', () => {
      const out = asPhoneTextsUnsaidAtStop({
        why: { kind: 'absent', serial: SERIAL },
        treeDir: TREE,
        seats: SEATS,
        isOrphan: true,
        dirYours: DIR_YOURS,
      });
      then('it names the serial and that the seat is unknown', () => {
        expect(out).toContain('you: serial 4c1e8b27, seat unknown');
        expect(out).toMatchSnapshot();
      });
      then('its cure is to run from the clone itself, never to wait', () => {
        expect(out).toContain('run the phone from the clone itself');
        expect(out).toContain('rhx clone list');
        expect(out).not.toContain('once the grove is calm');
      });
    });
  });

  given('[case7] a fault of the hook itself', () => {
    when('[t0] rendered', () => {
      const out = asPhoneTextsUnsaidAtStop({
        why: { kind: 'fault', line: 'EACCES: permission denied' },
        treeDir: TREE,
        seats: SEATS,
        isOrphan: false,
        dirYours: DIR_YOURS,
      });
      then('it names the fault', () => {
        expect(out).toContain('the stop hook faulted (EACCES');
        expect(out).toMatchSnapshot();
      });
    });
  });

  given('[case8] a seat whose only record that waits is unreadable', () => {
    when('[t0] rendered', () => {
      const out = asPhoneTextsUnsaidAtStop({
        why: { kind: 'roster-slow', serial: SERIAL, timeout: { seconds: 20 } },
        treeDir: TREE,
        seats: [
          genSeat({
            clone: 'foreman',
            entries: [],
            unreadable: [
              {
                path: `${CACHE}/clone=foreman/text.0009.in.json`,
                reason: 'phone text record has an unknown shape',
                way: 'in',
              },
            ],
          }),
        ],
        isOrphan: false,
        dirYours: DIR_YOURS,
      });
      then('the seat is counted and named, never dropped', () => {
        expect(out).toContain('🦫📬 1 text waits in this tree');
        expect(out).toContain('foreman: 1 unreadable');
        expect(out).toMatchSnapshot();
      });
    });
  });

  given('[case9] a seat with texts and an unreadable record', () => {
    when('[t0] rendered', () => {
      const out = asPhoneTextsUnsaidAtStop({
        why: { kind: 'roster-slow', serial: SERIAL, timeout: { seconds: 20 } },
        treeDir: TREE,
        seats: [
          genSeat({
            clone: 'mechanic',
            entries: [TEXT_A, TEXT_C],
            unreadable: [
              {
                path: `${CACHE}/clone=mechanic/text.0009.in.json`,
                reason: 'phone text record has an unknown shape',
                way: 'in',
              },
            ],
          }),
        ],
        isOrphan: false,
        dirYours: DIR_YOURS,
      });
      then('both are counted on one line', () => {
        expect(out).toContain('🦫📬 3 texts wait in this tree');
        expect(out).toContain(
          'mechanic: 2, from director (1), foreman (1); 1 unreadable',
        );
      });
      then('the combined seat line matches its snapshot', () => {
        expect(out).toMatchSnapshot();
      });
    });
  });
});
