import type { PhoneAddress } from '@src/domain.objects/phone/PhoneAddress';
import type { PhoneAddressOfAdapter } from '@src/domain.objects/phone/PhoneAddressOfAdapter';

import type { PhoneAdapter } from '../adapters/PhoneAdapter';
import type { PhoneContext } from '../PhoneContext';
import { asPhoneAddressFromInput } from './asPhoneAddressFromInput';
import { asPhoneAddressParts } from './asPhoneAddressParts';
import { asPhoneTargetOfAdapterFromInput } from './asPhoneTargetOfAdapterFromInput';
import { PHONE_GROVE_KEYS } from './PHONE_GROVE_KEYS';

/**
 * .what = a typed address, cast by the adapter its first key names
 */
export type PhoneTarget =
  | { adapter: 'grove'; address: PhoneAddress }
  | { adapter: PhoneAdapter; address: PhoneAddressOfAdapter };

/**
 * .what = casts a typed address by its first key: the grove's extant cast, or an adapter's
 * .why = `grove=` and `@:` keep the extant cast byte for byte (backcompat); any other first key
 *        names an adapter, which casts the rest, or the refusal that lists the known keys
 */
export const asPhoneTargetFromInput = (
  input: {
    raw: string;
    self: { grove: string; tree: string };
  },
  context: Pick<PhoneContext, 'adapters'>,
): PhoneTarget => {
  const raw = input.raw.trim();
  const keyFirst = asPhoneAddressKeyFirst({ raw });

  // the grove: the extant cast, unchanged. a grove key first, out of order, is the grove's too:
  // its cast names the one canonical order
  if (keyFirst === null || PHONE_GROVE_KEYS.includes(keyFirst))
    return { adapter: 'grove', address: asPhoneAddressFromInput(input) };

  // any other first key: its adapter casts the rest
  return asPhoneTargetOfAdapterFromInput({ raw }, context);
};

/**
 * .what = the first key of a `phone://` address, or null for `@:` and any unparsed form
 * .why = a form that is neither is the extant cast's to refuse, with its own words
 */
const asPhoneAddressKeyFirst = (input: { raw: string }): string | null => {
  if (!input.raw.startsWith('phone://')) return null;
  const [first] = asPhoneAddressParts(input);
  return first?.key || null;
};
