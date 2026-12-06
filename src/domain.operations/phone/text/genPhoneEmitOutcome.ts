import type { PhoneAddressOfAdapter } from '@src/domain.objects/phone/PhoneAddressOfAdapter';
import type { PhoneCredential } from '@src/domain.objects/phone/PhoneCredential';
import type { PhoneEmitOutcome } from '@src/domain.objects/phone/PhoneEmitOutcome';
import type { PhoneTextRecord } from '@src/domain.objects/phone/PhoneTextRecord';

import type { PhoneAdapter } from '../adapters/PhoneAdapter';
import type { PhoneContext } from '../PhoneContext';
import { asPhoneEmitOutcomeOfThrow } from './asPhoneEmitOutcomeOfThrow';

/**
 * .what = the emit or the reply, and a throw cast to its outcome
 * .why = a send that throws mid-call must still settle; the cast is `asPhoneEmitOutcomeOfThrow`
 * .note = the keys arrive as credentials, so the emit reads no keyrack: a throw here is the post
 */
export const genPhoneEmitOutcome = async (
  input: {
    adapter: PhoneAdapter;
    address: PhoneAddressOfAdapter;
    record: PhoneTextRecord;
    target: { exid: string } | null;
    self: string;
    credentials: PhoneCredential[];
  },
  context: PhoneContext,
): Promise<{ outcome: PhoneEmitOutcome; defect: unknown }> => {
  try {
    if (input.target && input.adapter.reply)
      return {
        outcome: await input.adapter.reply(
          { ...input, target: input.target },
          context,
        ),
        defect: null,
      };
    return { outcome: await input.adapter.emit(input, context), defect: null };
  } catch (error) {
    return asPhoneEmitOutcomeOfThrow({ error });
  }
};
