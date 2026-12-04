import * as fs from 'fs';
import * as path from 'path';
import { genTempDir, given, then, useThen, when } from 'test-fns';

import type { PhoneMailboxEntry } from '@src/access/daos/daoPhoneMailbox';
import { PhoneTextRecord } from '@src/domain.objects/phone/PhoneTextRecord';

import { getAllPhonePullAges } from './getAllPhonePullAges';

const FROM =
  'phone://grove=grove-sandpine-v20260901/tree=notebook/clone=director';

const genEntry = (input: {
  uuid: string;
  to: string;
  reason: string | null;
}): PhoneMailboxEntry => ({
  path: `/mailbox/text.${input.uuid}.out.json`,
  record: new PhoneTextRecord({
    uuid: input.uuid,
    way: 'out',
    group: null,
    re: null,
    from: FROM,
    to: input.to,
    what: 'where is book-a-lesson?',
    status: 'QUEUED',
    reason: input.reason,
  }),
});

const toPopOs = 'phone://grove=pop-os/tree=notebook/clone=director';
const toLaptop = 'phone://grove=bert-laptop/tree=notebook/clone=director';

/**
 * .what = write a `.puller` marker for a grove, with its mtime set to `ageSeconds` ago
 */
const setPullerMarker = (input: {
  spoolDir: string;
  grove: string;
  ageSeconds: number;
}) => {
  const groveDir = path.join(input.spoolDir, `grove=${input.grove}`);
  fs.mkdirSync(groveDir, { recursive: true });
  const marker = path.join(groveDir, '.puller');
  fs.writeFileSync(marker, '');
  const seenAt = new Date(Date.now() - input.ageSeconds * 1000);
  fs.utimesSync(marker, seenAt, seenAt);
};

describe('getAllPhonePullAges', () => {
  given('[case1] a thread with one text that awaits a pull from pop-os', () => {
    const entries = [
      genEntry({
        uuid: '7f3e9a02-d9b8-4e15-a6c3-71f20e4d9c05',
        to: toPopOs,
        reason: 'awaits pull from pop-os',
      }),
    ];

    when('[t0] pop-os pulled 90s ago', () => {
      const result = useThen('it reads the ages', async () => {
        const spoolDir = genTempDir({ slug: 'pull-ages-c1t0' });
        setPullerMarker({ spoolDir, grove: 'pop-os', ageSeconds: 90 });
        return getAllPhonePullAges({ entries }, { spoolDir });
      });

      then('the age is about 90 seconds', () => {
        expect(Object.keys(result)).toEqual(['pop-os']);
        expect(result['pop-os']).toBeGreaterThanOrEqual(89);
        expect(result['pop-os']).toBeLessThan(100);
      });
    });

    when('[t1] pop-os never pulled', () => {
      const result = useThen('it reads the ages', async () =>
        getAllPhonePullAges(
          { entries },
          { spoolDir: genTempDir({ slug: 'pull-ages-c1t1' }) },
        ),
      );

      then('the age is null', () => {
        expect(result).toEqual({ 'pop-os': null });
      });
    });

    when('[t2] the pull marker is stamped ahead of this clock', () => {
      const result = useThen('it reads the ages', async () => {
        const spoolDir = genTempDir({ slug: 'pull-ages-c1t2' });
        setPullerMarker({ spoolDir, grove: 'pop-os', ageSeconds: -3600 });
        return getAllPhonePullAges({ entries }, { spoolDir });
      });

      then('the age is 0, never negative', () => {
        expect(result).toEqual({ 'pop-os': 0 });
      });
    });
  });

  given('[case2] a thread whose texts await no pull, or two groves', () => {
    const entries = [
      genEntry({
        uuid: '7f3e9a02-d9b8-4e15-a6c3-71f20e4d9c05',
        to: toPopOs,
        reason: 'awaits pull from pop-os',
      }),
      genEntry({
        uuid: '8a4fb113-eac9-4f26-b7d4-82a31f5eadd6',
        to: toPopOs,
        reason: 'awaits pull from pop-os',
      }),
      genEntry({
        uuid: '9b50c224-fbda-4a37-88e5-93b420f6bfe7',
        to: toLaptop,
        reason: 'awaits pull from bert-laptop',
      }),
      genEntry({
        uuid: 'ac61d335-0ceb-4b48-99f6-a4c531a70ff8',
        to: toLaptop,
        reason: 'the receiver is at a modal',
      }),
    ];

    when('[t0] both groves pulled', () => {
      const result = useThen('it reads the ages', async () => {
        const spoolDir = genTempDir({ slug: 'pull-ages-c2t0' });
        setPullerMarker({ spoolDir, grove: 'pop-os', ageSeconds: 10 });
        setPullerMarker({ spoolDir, grove: 'bert-laptop', ageSeconds: 20 });
        return getAllPhonePullAges({ entries }, { spoolDir });
      });

      then('each awaited grove is read once, by name', () => {
        expect(Object.keys(result).sort()).toEqual(['bert-laptop', 'pop-os']);
      });
    });

    when('[t1] no text awaits a pull', () => {
      const result = useThen('it reads the ages', async () =>
        getAllPhonePullAges(
          {
            entries: [
              genEntry({
                uuid: 'bd72e446-1dfc-4c59-aa07-b5d642b81009',
                to: toLaptop,
                reason: 'the receiver is at a modal',
              }),
            ],
          },
          { spoolDir: genTempDir({ slug: 'pull-ages-c2t1' }) },
        ),
      );

      then('no grove is read', () => {
        expect(result).toEqual({});
      });
    });
  });
});
