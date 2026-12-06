import { asPhoneKeyAddress } from './asPhoneKeyAddress';
import { PHONE_KEYRACK } from './PHONE_KEYRACK';

/**
 * .what = the keyrack command that sets one phone key on one vault, at the place that vault keeps it
 * .why = the human types the secret into keyrack's own hidden prompt, so the secret never passes
 *        through the phone's process; the key address follows the vault's reach rule (F24)
 * .note = every phone key is a static secret, so its mechanism is named, never asked: keyrack can
 *         only ask at a terminal, and a prompt the answer is fixed for is friction
 */
export const asPhoneKeyrackSetCommand = (input: {
  key: string;
  reach: string;
  vault: string;
}): string => {
  const address = asPhoneKeyAddress(input);
  return [
    'rhx keyrack set',
    `--owner ${PHONE_KEYRACK.owner}`,
    `--key ${address.key}`,
    `--env ${PHONE_KEYRACK.env}`,
    `--org ${PHONE_KEYRACK.org}`,
    ...(address.reach ? [`--reach ${address.reach}`] : []),
    `--vault ${input.vault}`,
    '--mech PERMANENT_VIA_REPLICA',
  ].join(' ');
};
