import type { PhoneAuthKey } from '../adapters/PhoneAdapter';
import type { PhoneContext } from '../PhoneContext';
import { genPhoneAuthKey } from './genPhoneAuthKey';

/**
 * .what = each key of a reach read from the keyrack once: its value and vault, or null when absent
 * .why = every site that needs keys (the send gate, the contact grant, `phone.auth`) reads them
 *        here, so one send reads each key one time and hands the values on, never a second read
 *        that a relock could fail
 *
 * .name = getAll, though a read may unlock a locked vault once (an idempotent write)
 * .note = a key with no reach of its own is read at the default reach
 * .note = the secret goes back to the one caller that posts with it, and is never logged
 */
export const getAllPhoneAuthKeysOfReach = async (
  input: { keys: PhoneAuthKey[]; reach: string },
  context: Pick<PhoneContext, 'keyrackGet' | 'shx'> & {
    log?: (line: string) => void;
  },
): Promise<
  {
    key: string;
    role: PhoneAuthKey['role'];
    label: string;
    reach: string;
    found: { secret: string; vault: string } | null;
  }[]
> => {
  // .note = deliberate mutation: one key at a time, so a locked vault unlocks once
  const keys: {
    key: string;
    role: PhoneAuthKey['role'];
    label: string;
    reach: string;
    found: { secret: string; vault: string } | null;
  }[] = [];
  for (const key of input.keys) {
    const reach = key.reach ?? input.reach;
    const found = await genPhoneAuthKey({ key: key.key, reach }, context);
    keys.push({
      key: key.key,
      role: key.role,
      label: key.label,
      reach,
      found,
    });
  }
  return keys;
};
