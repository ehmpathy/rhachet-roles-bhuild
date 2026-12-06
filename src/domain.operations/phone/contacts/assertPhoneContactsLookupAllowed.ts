import { genPhoneContactsLookupRefusal } from '../render/genPhoneContactsLookupRefusal';
import { getOnePhoneContactsUses } from './getOnePhoneContactsUses';

/**
 * .what = refuses a lookup of members or channels from a clone whose tree meter is not allowed
 * .why = the lookup is the read half of `phone.contacts set`: it answers whom to add, so it sits
 *        behind the meter that guards the add. a human needs no meter read, so a meter file no
 *        reader can parse never blocks the human who repairs it
 */
export const assertPhoneContactsLookupAllowed = async (input: {
  isHuman: boolean;
  treeDir: string;
}): Promise<void> => {
  if (input.isHuman) return;
  const meter = await getOnePhoneContactsUses({ treeDir: input.treeDir });
  if (meter === 'allowed') return;
  throw genPhoneContactsLookupRefusal({ meter });
};
