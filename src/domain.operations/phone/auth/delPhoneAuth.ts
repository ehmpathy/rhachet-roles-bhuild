import type { PhoneContext } from '../PhoneContext';
import { genPhoneRefusal } from '../render/genPhoneRefusal';
import { asPhoneAuthReach } from './asPhoneAuthReach';
import { asPhoneKeyrackDelCommand } from './asPhoneKeyrackDelCommand';
import { getAllPhoneAuthKeys } from './getAllPhoneAuthKeys';

/**
 * .what = removes the auth keys of one app root from the keyrack
 * .why = a human revokes a workspace in one call; every send to it is refused after, with the gen
 *        command that sets it up again
 *
 * .note = a key on aws.params is removed for every grove of the camp; the output names each vault
 * .note = idempotent: a key already absent is skipped
 */
export const delPhoneAuth = async (
  input: { reach: string },
  context: PhoneContext,
): Promise<{
  adapter: string;
  reach: string;
  keys: {
    key: string;
    label: string;
    vault: string | null;
    isRemoved: boolean;
  }[];
}> => {
  const { adapter, reach } = asPhoneAuthReach({ raw: input.reach }, context);

  // only a human removes a key
  if (!context.isTty)
    throw genPhoneRefusal({
      vibe: 'bummer, only a human removes a key',
      headline: 'phone.auth del needs a human at the terminal',
      nodes: [
        {
          text: `a human runs, in a terminal: rhx phone.auth del --reach ${reach}`,
        },
      ],
    });

  // .note = deliberate mutation: one removal at a time, in key order
  const keysBefore = await getAllPhoneAuthKeys({ adapter, reach }, context);
  const keys: {
    key: string;
    label: string;
    vault: string | null;
    isRemoved: boolean;
  }[] = [];
  for (const key of keysBefore) {
    if (key.vault === null) {
      keys.push({
        key: key.key,
        label: key.label,
        vault: null,
        isRemoved: false,
      });
      continue;
    }
    await context.shx(
      asPhoneKeyrackDelCommand({
        key: key.key,
        reach: key.reach,
        vault: key.vault,
      }),
    );
    keys.push({
      key: key.key,
      label: key.label,
      vault: key.vault,
      isRemoved: true,
    });
  }
  return { adapter: adapter.name, reach, keys };
};
