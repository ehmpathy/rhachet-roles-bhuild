import { ConstraintError } from 'helpful-errors';

import type { PhoneEmitOutcome } from '@src/domain.objects/phone/PhoneEmitOutcome';

import { isPhoneFaultAbsorbable } from '../isPhoneFaultAbsorbable';
import { asPhoneErrorHeadline } from '../render/asPhoneErrorHeadline';

/**
 * .what = the outcome a throw from the emit settles with, and the defect to rethrow, if any
 * .why = a send that throws mid-call must still settle; a throw of the post may come after the far
 *        end took the text, so it settles FAULTED and may have landed
 *
 * .note = a refusal (a ConstraintError) is the exception: a gate raises it before a byte leaves, so
 *         it settles REFUSED, never FAULTED with mayHaveLanded, and is rethrown once settled. this
 *         rests on the throw-class contract `PhoneAdapter.emit` declares: no adapter throws a
 *         ConstraintError once its post is under way
 * .note = any other expected fault (an errno, a helpful error) settles FAULTED and ends there; any
 *         other throw is a defect: it settles FAULTED too, then the caller rethrows it, stack whole
 */
export const asPhoneEmitOutcomeOfThrow = (input: {
  error: unknown;
}): { outcome: PhoneEmitOutcome; defect: unknown } => {
  const { error } = input;
  const message = error instanceof Error ? error.message : String(error);
  if (error instanceof ConstraintError)
    return {
      outcome: {
        fate: 'REFUSED',
        reason: `the send was refused before a byte left: ${asPhoneErrorHeadline({ error })}`,
        fix: 'no byte left; fix what the refusal names, then send again',
        isIdWrong: false,
      },
      defect: error,
    };
  return {
    outcome: {
      fate: 'FAULTED',
      reason: `the send threw: ${message}; the far end may have it, check before a resend`,
      mayHaveLanded: true,
    },
    defect: isPhoneFaultAbsorbable({ error }) ? null : error,
  };
};
