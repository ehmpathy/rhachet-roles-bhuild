import type { PhoneEmitOutcome } from '@src/domain.objects/phone/PhoneEmitOutcome';
import type { PhoneTextRecord } from '@src/domain.objects/phone/PhoneTextRecord';

import { asPhoneTextReasonWithFix } from './asPhoneTextReasonWithFix';

/**
 * .what = the status, reason, and far-end id a record settles with, per outcome
 * .why = a REFUSED record carries its fix beside its reason, so `phone.text get` names the cure
 */
export const asPhoneEmitSettle = (input: {
  outcome: PhoneEmitOutcome;
}): {
  status: PhoneTextRecord['status'];
  reason: string | null;
  exid: string | null;
} => {
  const { outcome } = input;
  if (outcome.fate === 'DELIVERED')
    return { status: 'DELIVERED', reason: null, exid: outcome.exid };
  if (outcome.fate === 'REFUSED')
    return {
      status: 'REFUSED',
      reason: asPhoneTextReasonWithFix(outcome),
      exid: null,
    };
  return { status: 'FAULTED', reason: outcome.reason, exid: null };
};
