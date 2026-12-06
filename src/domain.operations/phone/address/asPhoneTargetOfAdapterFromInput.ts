import type { PhoneAddressOfAdapter } from '@src/domain.objects/phone/PhoneAddressOfAdapter';

import { getOnePhoneAdapter } from '../adapters/getOnePhoneAdapter';
import type { PhoneAdapter } from '../adapters/PhoneAdapter';
import type { PhoneContext } from '../PhoneContext';
import { genPhoneRefusal } from '../render/genPhoneRefusal';
import { asPhoneAddressParts } from './asPhoneAddressParts';

/**
 * .what = casts an address into an outside app by the adapter its first key names
 * .why = an adapter address needs no seat to be cast: its first key picks the adapter, and the
 *        adapter casts the rest. a reader that already knows the address is an adapter's (a stored
 *        `to`) casts it here, with no grove or tree to invent
 *
 * .note = the grove is no app: a first key of `grove` is refused here, so the type that comes
 *         back always has an emit
 */
export const asPhoneTargetOfAdapterFromInput = (
  input: { raw: string },
  context: Pick<PhoneContext, 'adapters'>,
): { adapter: PhoneAdapter; address: PhoneAddressOfAdapter } => {
  const raw = input.raw.trim();
  const [first, ...rest] = asPhoneAddressParts({ raw });
  const adapter = getOnePhoneAdapter({ name: first?.key ?? '', raw }, context);
  if (adapter.kind !== 'app')
    throw genPhoneRefusal({
      vibe: 'bummer, that is no outside app',
      headline: `${raw} names ${adapter.name}, which is no outside app`,
      nodes: [{ text: 'a grove is reached as @<clone>, or phone://grove=...' }],
    });
  return {
    adapter,
    address: adapter.asAddress({ raw, root: first?.value ?? '', rest }),
  };
};
