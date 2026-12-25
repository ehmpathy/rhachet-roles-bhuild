import { ConstraintError } from 'helpful-errors';
import { relative } from 'path';

import { daoRadioTaskRecord } from '@src/access/daos/daoRadioTaskRecord';
import { RadioTaskRecord } from '@src/domain.objects/RadioTaskRecord';

import { isRadioPromiseHoldReason } from '../promise/isRadioPromiseHoldReason';
import { getOneRadioTaskRecordHeldByKey } from './getOneRadioTaskRecordHeldByKey';
import { isRadioRecordAuthReplayable } from './isRadioRecordAuthReplayable';
import { withRadioDrainLock } from './withRadioDrainLock';

/**
 * .what = the reason an amended record keeps, or null when the amend cured what held it
 * .why = `queue get` must not repeat advice the amend already took: a new auth clears the last
 *        fault, which was the verdict on the old auth; a vouch clears a hold for its promise. a
 *        body-only amend cures neither, so the reason and its fix stay on record
 */
const asReasonAfterAmend = (input: {
  record: RadioTaskRecord;
  auth: string | null;
  promise: string | null;
}): string | null => {
  const isCuredByVouch =
    input.promise !== null && isRadioPromiseHoldReason(input.record.reason);
  if (input.auth !== null || isCuredByVouch) return null;
  return input.record.reason;
};

/**
 * .what = the promise an amended record holds
 * .why = a promise vouches only for the text it came with: one on this amend vouches for the
 *        record as the amend leaves it, and a new body with none clears the old vouch
 */
const asPromiseAfterAmend = (input: {
  record: RadioTaskRecord;
  description: string | null;
  promise: string | null;
}): string | null => {
  if (input.promise !== null) return input.promise;
  if (input.description !== null) return null;
  return input.record.promise;
};

/**
 * .what = amend the auth, the body, or the promise of one held record; its place in line, target,
 *         and identity stay as they were, and naught is sent
 * .why = a record set aside on an access fault can land under another auth (#603) without a
 *        drop and a re-push; the next drain sends it on its new terms
 *
 * .note = the title is the identity of a create (asRadioTaskRecordKey), so no amend may touch
 *         it; a retitle is a del + re-push (F5)
 * .note = a promise is taken per record, never for the whole queue: each text is read before it is
 *         vouched for
 * .note = runs under the drain lock, so an amend never lands mid-send: it waits for the drain,
 *         then acts on what the drain left (a record the drain delivered is refused as settled)
 */
const _setRadioTaskRecordAmended = async (
  input: {
    key: string;
    auth: string | null;
    description: string | null;
    promise: string | null;
  },
  context: { cwd: string },
): Promise<{
  before: RadioTaskRecord;
  after: RadioTaskRecord;
  dir: string;
  path: string;
}> => {
  // an amend must name at least one field
  if (
    input.auth === null &&
    input.description === null &&
    input.promise === null
  )
    throw new ConstraintError(
      'naught to amend; pass --auth, --description, and/or --promise',
    );

  // a body may be replaced, never blanked: an empty arg or an empty @stdin is a slip, and a
  // create sent with no body reaches upstream as an empty task
  if (input.description !== null && input.description.trim() === '')
    throw new ConstraintError(
      '--description is empty; a held record keeps a body. pass the new body (or pipe it via --description @stdin), or omit --description to keep the current one',
      { key: input.key },
    );

  // a stored auth may name a mode, never a command: a drain refuses to replay it, so the
  // amend would promise a send that never comes
  if (!isRadioRecordAuthReplayable({ auth: input.auth }))
    throw new ConstraintError(
      `--auth ${input.auth} cannot be stored on a record; a drain never replays a stored auth that runs a shell or names an unsafe owner or var. pass it to the drain instead: rhx radio.task.queue drain --auth '${input.auth}'`,
    );

  // the record must be held
  const { record, dir } = getOneRadioTaskRecordHeldByKey(
    { key: input.key, verb: 'set' },
    context,
  );

  // write the amend whole; heldSeq and identity are kept
  const after = daoRadioTaskRecord.set.upsert({
    dir,
    record: new RadioTaskRecord({
      ...record,
      auth: input.auth ?? record.auth,
      description: input.description ?? record.description,
      reason: asReasonAfterAmend({ ...input, record }),
      promise: asPromiseAfterAmend({ ...input, record }),
    }),
  });

  // name where the amended record is kept, from the repo root, as `del` names `kept at`
  return {
    before: record,
    after,
    dir,
    path: relative(
      context.cwd,
      daoRadioTaskRecord.get.path({ dir, key: record.key }),
    ),
  };
};

export const setRadioTaskRecordAmended = withRadioDrainLock(
  _setRadioTaskRecordAmended,
);
