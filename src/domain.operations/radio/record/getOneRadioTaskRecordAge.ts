import type { IsoTimeStamp } from 'iso-time';

import { daoRadioTaskRecord } from '@src/access/daos/daoRadioTaskRecord';
import type { RadioTaskRecord } from '@src/domain.objects/RadioTaskRecord';

import {
  asRadioTaskRecordAge,
  type RadioTaskRecordAge,
} from './asRadioTaskRecordAge';

/**
 * .what = how long a queued record has waited: since the `heldAt` its age file names, else since its
 *         record file was last written
 * .why = the stop reminder judges each record against the 30 min bound
 */
export const getOneRadioTaskRecordAge = (input: {
  record: RadioTaskRecord;
  dir: string;
  now: IsoTimeStamp;
}): RadioTaskRecordAge => {
  // the two instants the dao can name for this record
  const ref = { dir: input.dir, key: input.record.key };
  const heldAt = daoRadioTaskRecord.get.heldAt(ref);
  const writtenAt = daoRadioTaskRecord.get.writtenAt(ref);

  // the age, from the truer of the two
  return asRadioTaskRecordAge({ heldAt, writtenAt, now: input.now });
};
