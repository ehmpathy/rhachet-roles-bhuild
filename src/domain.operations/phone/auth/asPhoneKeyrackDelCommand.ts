import { asPhoneKeyAddress } from './asPhoneKeyAddress';
import { PHONE_KEYRACK } from './PHONE_KEYRACK';

/**
 * .what = the keyrack command that removes one phone key from the place its vault keeps it
 * .why = the twin of `asPhoneKeyrackSetCommand`: a key set at a reach is removed at that reach, and
 *        one set under a scoped name is removed by that name (F24)
 */
export const asPhoneKeyrackDelCommand = (input: {
  key: string;
  reach: string;
  vault: string;
}): string => {
  const address = asPhoneKeyAddress(input);
  return [
    'rhx keyrack del',
    `--owner ${PHONE_KEYRACK.owner}`,
    `--key ${address.key}`,
    `--env ${PHONE_KEYRACK.env}`,
    `--org ${PHONE_KEYRACK.org}`,
    ...(address.reach ? [`--reach ${address.reach}`] : []),
  ].join(' ');
};
