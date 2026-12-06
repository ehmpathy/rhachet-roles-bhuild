import type {
  PhoneAdapterContext,
  PhoneLookupKind,
  PhoneLookupResult,
} from '../adapters/PhoneAdapter';
import { asPhoneAuthReach } from '../auth/asPhoneAuthReach';
import type { PhoneContext } from '../PhoneContext';
import { genPhoneRefusal } from '../render/genPhoneRefusal';

/**
 * .what = the members or channels of one app's root, narrowed by a search
 * .why = `phone.contacts get --reach <reach> --members|--channels` asks the adapter of the reach, so
 *        the core names no supplier; an app with no roster (the grove) is refused with what to run
 */
export const getOnePhoneContactsLookup = async (
  input: { reach: string; kind: PhoneLookupKind; search: string | null },
  context: Pick<PhoneContext, 'adapters'> & PhoneAdapterContext,
): Promise<{ reach: string; result: PhoneLookupResult }> => {
  const { adapter, reach } = asPhoneAuthReach({ raw: input.reach }, context);
  if (!adapter.lookup)
    throw genPhoneRefusal({
      vibe: 'bummer, that app has no roster to read',
      headline: `${reach} has no ${input.kind} to look up`,
      nodes: [
        {
          text: `${adapter.name} is reached by its clones: rhx phone.contacts get`,
        },
        {
          text: 'a lookup reads an outside app: --reach phone://slack=<workspace>',
        },
      ],
    });
  const result = await adapter.lookup(
    { reach, kind: input.kind, search: input.search },
    context,
  );
  return { reach, result };
};
