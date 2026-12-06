import type { PhoneContext } from '../PhoneContext';
import { delPhoneContactKeys } from './delPhoneContactKeys';

/**
 * .what = clears each id of a contact from the keyrack when the far end refused it as wrong
 * .why = a post refused for a wrong id must not post with it again; the human's rerun of the
 *        contact set asks for it fresh
 *
 * .note = each key is cleared from the vault it was read from; a right id is left alone
 */
export const delPhoneContactKeysIfIdWrong = async (
  input: {
    isIdWrong: boolean;
    keys: { key: string; reach: string; vault: string }[];
  },
  context: Pick<PhoneContext, 'shx'>,
): Promise<void> => {
  if (!input.isIdWrong) return;
  for (const key of input.keys)
    await delPhoneContactKeys({ keys: [key], vault: key.vault }, context);
};
