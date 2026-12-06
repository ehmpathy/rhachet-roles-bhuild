import { MalfunctionError } from 'helpful-errors';

import type { SdkSlack } from '@src/access/sdks/sdkSlack';

import { genPhoneAdapterGated } from './genPhoneAdapterGated';
import { phoneAdapterGrove } from './grove/phoneAdapterGrove';
import type { PhoneAdapterAny } from './PhoneAdapter';
import { genPhoneAdapterSlack } from './slack/genPhoneAdapterSlack';

/**
 * .what = every adapter the phone knows, by the first key of its addresses, each built with its own sdk
 * .why = the one place a new adapter is added, and the composition root's one call: the core looks
 *        an adapter up by name and never names a supplier or its sdk. each app adapter leaves here
 *        behind the secret gate, so no path to an outside app skips it
 *
 * .note = two adapters under one name is a defect, caught at once
 */
export const genPhoneAdapters = (input: {
  sdkSlack: SdkSlack;
}): Record<string, PhoneAdapterAny> => {
  const list: PhoneAdapterAny[] = [
    phoneAdapterGrove,
    genPhoneAdapterGated({
      adapter: genPhoneAdapterSlack({ sdk: input.sdkSlack }),
    }),
  ];
  const names = list.map((adapter) => adapter.name);
  const twin = names.find((name, index) => names.indexOf(name) !== index);
  if (twin)
    throw new MalfunctionError('two phone adapters share one name', {
      name: twin,
    });
  return Object.fromEntries(list.map((adapter) => [adapter.name, adapter]));
};
