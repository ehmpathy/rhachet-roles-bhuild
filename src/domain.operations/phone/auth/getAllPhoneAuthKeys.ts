import type { PhoneAdapterBase } from '../adapters/PhoneAdapter';
import type { PhoneContext } from '../PhoneContext';
import { getAllPhoneAuthKeysOfReach } from './getAllPhoneAuthKeysOfReach';

/**
 * .what = each auth key a reach needs, and the vault it was found on, or null when absent
 * .why = `phone.auth get` and `gen` both read which keys are set before they act; the value is
 *        read only to learn its vault, and never returned
 *
 * .name = getAll, though the read may unlock a locked vault once (an idempotent write)
 */
export const getAllPhoneAuthKeys = async (
  input: { adapter: PhoneAdapterBase; reach: string },
  context: Pick<PhoneContext, 'keyrackGet' | 'shx'>,
): Promise<
  { key: string; label: string; reach: string; vault: string | null }[]
> => {
  const keys = await getAllPhoneAuthKeysOfReach(
    {
      keys: input.adapter.auth.keys({ reach: input.reach }),
      reach: input.reach,
    },
    context,
  );
  return keys.map((one) => ({
    key: one.key,
    label: one.label,
    reach: one.reach,
    vault: one.found?.vault ?? null,
  }));
};
