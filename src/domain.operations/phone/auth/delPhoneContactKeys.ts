import type { PhoneContext } from '../PhoneContext';
import { asPhoneKeyrackDelCommand } from './asPhoneKeyrackDelCommand';

/**
 * .what = removes each id of a contact from the keyrack
 * .why = a hello refused for a wrong id clears that id, so the human's rerun asks for it again
 *        rather than reuse the wrong one
 *
 * .note = idempotent: a del of an id already absent is a no-op in the keyrack
 */
export const delPhoneContactKeys = async (
  input: { keys: { key: string; reach: string }[]; vault: string },
  context: Pick<PhoneContext, 'shx'>,
): Promise<void> => {
  // .note = one del at a time, in key order
  for (const key of input.keys)
    await context.shx(
      asPhoneKeyrackDelCommand({
        key: key.key,
        reach: key.reach,
        vault: input.vault,
      }),
    );
};
