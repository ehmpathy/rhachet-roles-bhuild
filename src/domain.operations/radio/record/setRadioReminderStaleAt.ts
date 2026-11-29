import { writeFileSync } from 'fs';
import type { IsoTimeStamp } from 'iso-time';

import { asErrorCode } from '@src/infra/errors/asErrorCode';

/**
 * .what = write the instant the stop reminder's verdict goes stale, as the bash front reads it: one
 *         epoch second on one line, 0 = never
 * .why = bash compares integers only; the cast to epoch seconds happens here, at the boundary to the
 *        bash front, and nowhere inside
 *
 * .note = idempotent: the file is overwritten whole on each run
 * .note = best-effort by contract: the file only lets the bash front keep the verdict, so a system
 *         fault on the write (an unwritable dir, a full disk) costs one cold read and is reported back,
 *         never thrown. any other error is a defect and fails loud
 */
export const setRadioReminderStaleAt = (input: {
  path: string;
  staleAt: IsoTimeStamp | null;
}): { kept: true } | { kept: false; fault: string } => {
  const staleAtSec =
    input.staleAt === null ? 0 : Math.floor(Date.parse(input.staleAt) / 1000);
  try {
    writeFileSync(input.path, `${staleAtSec}\n`);
    return { kept: true };
  } catch (error) {
    // only a system fault (it carries a code) is the cache's to absorb
    const fault = asErrorCode({ error });
    if (fault === null) throw error;
    return { kept: false, fault };
  }
};
