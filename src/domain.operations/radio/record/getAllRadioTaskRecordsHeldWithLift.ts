import type { RadioTaskRecord } from '@src/domain.objects/RadioTaskRecord';
import { getAllRadioUsagePermissions } from '@src/domain.operations/radio/permission/getAllRadioUsagePermissions';

import { asRadioTaskRecordLift } from './asRadioTaskRecordLift';
import { getAllRadioTaskRecordsHeld } from './getAllRadioTaskRecordsHeld';

/**
 * .what = every queued record, each with the command that lifts its gate (null if open) and the
 *         record dir it was read from
 * .why = the stop reminder tells the human what waits and how to free it, and reads each
 *        record's age beside it — from local files only, no network, no send
 *
 * .note = the gate states load once, whatever the backlog size; each record's
 *         gate is then computed from them
 */
export const getAllRadioTaskRecordsHeldWithLift = async (
  input: Record<string, never>,
  context: { cwd: string; homeDir: string | undefined },
): Promise<{ record: RadioTaskRecord; lift: string | null; dir: string }[]> => {
  // load the gate states once
  const states = await getAllRadioUsagePermissions(
    { cwd: context.cwd },
    { homeDir: context.homeDir },
  );

  // pair each queued record with the command that lifts its gate
  return getAllRadioTaskRecordsHeld({}, context).map(({ record, dir }) => ({
    record,
    lift: asRadioTaskRecordLift({ record, states }),
    dir,
  }));
};
