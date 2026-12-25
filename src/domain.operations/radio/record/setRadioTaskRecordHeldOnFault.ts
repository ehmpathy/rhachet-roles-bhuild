import type { RadioTaskRecord } from '@src/domain.objects/RadioTaskRecord';

import { asRadioErrorDetail } from './asRadioErrorDetail';
import { asRadioErrorHint } from './asRadioErrorHint';
import { asRadioUpstreamReason } from './asRadioUpstreamReason';
import { isRadioUpstreamReasonHalt } from './isRadioUpstreamReasonHalt';
import type { RadioTaskRecordFate } from './RadioTaskRecordFate';
import { setRadioTaskRecordHeld } from './setRadioTaskRecordHeld';

/**
 * .what = hold one record on a gh fault: a wall halts the drain, any other sets this one aside
 * .why = the visibility read and the request meet the same github under the same auth, so a
 *        fault of either settles in the same words, with the same fix (#511)
 *
 * .note = a re-push since the read is reported re-pushed, and a wall still halts the drain
 */
export const setRadioTaskRecordHeldOnFault = (input: {
  record: RadioTaskRecord;
  dir: string;
  fault: Error;
  faultText: string;
}): Extract<RadioTaskRecordFate, { fate: 'held' }> => {
  const reason = asRadioUpstreamReason({ message: input.faultText });
  return setRadioTaskRecordHeld({
    record: input.record,
    dir: input.dir,
    change: { reason },
    detail: asRadioErrorDetail({
      message: input.fault.message,
      hint: asRadioErrorHint({ error: input.fault }),
    }),
    halt: isRadioUpstreamReasonHalt({ reason }),
  });
};
