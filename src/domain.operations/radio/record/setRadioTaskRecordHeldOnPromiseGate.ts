import { RadioChannel } from '@src/domain.objects/RadioChannel';
import {
  type ContextDispatchRadio,
  isContextGithubAuth,
} from '@src/domain.objects/RadioContext';
import type { RadioTaskRecord } from '@src/domain.objects/RadioTaskRecord';
import { RadioTaskRecordStatus } from '@src/domain.objects/RadioTaskRecordStatus';
import { assure } from '@src/infra/types/assure';

import { isRadioPromiseOwedByRecord } from '../promise/isRadioPromiseOwedByRecord';
import { RADIO_PROMISE_HOLD_DETAIL } from '../promise/RADIO_PROMISE_HOLD_DETAIL';
import { RADIO_PROMISE_HOLD_REASON } from '../promise/RadioPromiseHoldReason';
import { asRadioContextWithSendLimit } from './asRadioContextWithSendLimit';
import type { RadioDrainDeadline } from './genRadioDrainDeadline';
import { genRadioGhSendLimitForStep } from './genRadioGhSendLimitForStep';
import { getOneRadioRepoVisibilityRead } from './getOneRadioRepoVisibilityRead';
import type { RadioTaskRecordFate } from './RadioTaskRecordFate';
import { setRadioTaskRecordHeld } from './setRadioTaskRecordHeld';
import { setRadioTaskRecordHeldOnFault } from './setRadioTaskRecordHeldOnFault';

/**
 * .what = the promise gate: hold a record that would carry unvouched text to a public repo
 * .why = a task text sent to a public repo cannot be taken back, so no request that carries text
 *        goes out until the repo reads private, or the text comes with an anonymized promise
 *
 * .note = null → the request may run. a held fate → no request; the reason is the machine code
 * .note = the push's own record is dropped, not held: its caller is told to check its text and
 *         re-run with the promise, so a held twin would wait for a vouch that arrives on a fresh
 *         push anyway. the drop is the same settle as a hold, so a re-run that landed since the
 *         drain read the record is left untouched (the re-push guard)
 * .note = a read that faults holds the record as a request fault does: the request would run under
 *         the same auth, on the same wire, so it would meet the same fault. naught is sent
 */
export const setRadioTaskRecordHeldOnPromiseGate = async (
  input: { record: RadioTaskRecord; dir: string },
  context: {
    radioContext: ContextDispatchRadio<RadioChannel>;
    push: { key: string; auth: string | null } | null;
    drainSendLimit:
      | {
          perCall: { milliseconds: number };
          perSend: { milliseconds: number };
        }
      | undefined;
    drainDeadline: RadioDrainDeadline;
  },
): Promise<Extract<RadioTaskRecordFate, { fate: 'held' }> | null> => {
  const { record, dir } = input;

  // only a gh channel reaches a public page; the record's channel decides, never its context
  if (record.via !== RadioChannel.GH_ISSUES) return null;

  // a gh record without a github context is a defect, so it fails loud, never open
  const contextGithub = assure(isContextGithubAuth, context.radioContext);

  // no text to leak, or a vouch on the record: no read
  if (!isRadioPromiseOwedByRecord({ record })) return null;

  // read the visibility under the record's own auth, bound by what the drain has left
  const limit = genRadioGhSendLimitForStep({
    sendLimit: context.drainSendLimit,
    deadline: context.drainDeadline,
  });
  const read = await getOneRadioRepoVisibilityRead(
    { record },
    assure(
      isContextGithubAuth,
      asRadioContextWithSendLimit({ radioContext: contextGithub, limit }),
    ),
  );

  // the read faulted: hold it as the request would have been
  if ('fault' in read)
    return setRadioTaskRecordHeldOnFault({ ...read, record, dir });

  // members only: free to send
  if (read.visibility !== 'public') return null;

  // public: the push's own record is dropped, any other is held for a vouch
  const isPushOwn = record.key === context.push?.key;
  return setRadioTaskRecordHeld({
    record,
    dir,
    change: isPushOwn
      ? {
          recordStatus: RadioTaskRecordStatus.DROPPED,
          reason: RADIO_PROMISE_HOLD_REASON,
        }
      : { reason: RADIO_PROMISE_HOLD_REASON },
    detail: RADIO_PROMISE_HOLD_DETAIL,
    halt: false,
  });
};
