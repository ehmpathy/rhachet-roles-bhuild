import { rmSync, utimesSync } from 'fs';
import { asIsoTimeStamp } from 'iso-time';
import * as path from 'path';
import { genTempDir, given, then, useBeforeAll, when } from 'test-fns';

import { daoRadioTaskRecord } from '@src/access/daos/daoRadioTaskRecord';
import { RadioChannel } from '@src/domain.objects/RadioChannel';
import { RadioTaskRecord } from '@src/domain.objects/RadioTaskRecord';
import { RadioTaskRecordStatus } from '@src/domain.objects/RadioTaskRecordStatus';
import { RadioTaskRepo } from '@src/domain.objects/RadioTaskRepo';

import { getOneRadioTaskRecordAge } from './getOneRadioTaskRecordAge';

const QUEUED_AT = '2033-05-18T03:00:00.000Z';

/**
 * .what = a temp worktree with one queued record, its age stamped at QUEUED_AT
 */
const genScene = (input: { slug: string }) => {
  const cwd = genTempDir({ slug: input.slug, git: true });
  const dir = path.join(cwd, '.behavior', '.radio');
  const record = daoRadioTaskRecord.set.upsert(
    {
      dir,
      record: new RadioTaskRecord({
        key: 'k1',
        kind: 'create',
        repo: new RadioTaskRepo({ owner: 'sandpine', name: 'svc-lessons' }),
        via: RadioChannel.GH_ISSUES,
        auth: null,
        idem: null,
        title: 'book-a-lesson reminder',
        description: 'remind the surfer of their lesson',
        exid: null,
        status: null,
        recordStatus: RadioTaskRecordStatus.QUEUED,
        reason: null,
        heldSeq: 1,
        deliveredExid: null,
        ownerSeat: null,
        awaitingHuman: null,
        askRef: null,
      }),
    },
    { env: {}, now: () => QUEUED_AT },
  );
  return { dir, record };
};

describe('getOneRadioTaskRecordAge', () => {
  given('[case1] a queued record with its age on file', () => {
    const scene = useBeforeAll(async () =>
      genScene({ slug: 'radio-age-heldat' }),
    );

    when('[t0] read 31 min 12 s after its first queue', () => {
      then('the age reads from the age file, in whole seconds', () => {
        const result = getOneRadioTaskRecordAge({
          record: scene.record,
          dir: scene.dir,
          now: asIsoTimeStamp('2033-05-18T03:31:12.700Z'),
        });
        expect(result).toEqual({
          since: asIsoTimeStamp(QUEUED_AT),
          age: { seconds: 31 * 60 + 12 },
          ageBy: 'heldAt',
        });
      });
    });

    when('[t1] read with a clock behind its first queue', () => {
      then('the age floors at zero, never negative', () => {
        const result = getOneRadioTaskRecordAge({
          record: scene.record,
          dir: scene.dir,
          now: asIsoTimeStamp('2033-05-18T02:00:00.000Z'),
        });
        expect(result.age).toEqual({ seconds: 0 });
      });
    });
  });

  given('[case2] a record a prior version queued: no age file', () => {
    const scene = useBeforeAll(async () => {
      const found = genScene({ slug: 'radio-age-mtime' });
      rmSync(path.join(found.dir, '.held', 'k1.json'));
      const mtime = new Date('2033-05-18T03:10:00.000Z');
      utimesSync(
        daoRadioTaskRecord.get.path({ dir: found.dir, key: 'k1' }),
        mtime,
        mtime,
      );
      return found;
    });

    when('[t0] read 45 min after the record file was last written', () => {
      then('the age reads from the record file mtime', () => {
        const result = getOneRadioTaskRecordAge({
          record: scene.record,
          dir: scene.dir,
          now: asIsoTimeStamp('2033-05-18T03:55:00.000Z'),
        });
        expect(result).toEqual({
          since: asIsoTimeStamp('2033-05-18T03:10:00.000Z'),
          age: { seconds: 45 * 60 },
          ageBy: 'file mtime',
        });
      });
    });
  });
});
