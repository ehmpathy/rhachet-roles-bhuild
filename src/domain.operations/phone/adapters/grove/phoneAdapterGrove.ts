import { PhoneAddressOfAdapter } from '@src/domain.objects/phone/PhoneAddressOfAdapter';

import type { PhoneAdapterOfGrove } from '../PhoneAdapter';

/**
 * .what = the grove entry of the adapter registry: clones over groves, the base adapter
 * .why = every adapter is named one way, so the cast, `phone.auth get`, and the registry list
 *        the grove beside the outside apps. its auth is ambient (the grove connection)
 *
 * .note = the type offers no emit, reply, or receive: the grove send keeps its extant path in
 *         setPhoneText (groups, the contacts meter, the daemon wake), and the compiler keeps the
 *         grove out of the app send
 */
export const phoneAdapterGrove: PhoneAdapterOfGrove = {
  kind: 'grove',
  name: 'grove',

  asAddress: (input) =>
    new PhoneAddressOfAdapter({
      adapter: 'grove',
      root: input.root,
      canonical: input.raw,
    }),

  auth: {
    keys: () => [],
    steps: () => [
      { text: 'no setup: a grove is reached by the grove connection' },
    ],
    prove: async () => ({ proof: 'ambient: the grove connection', warn: null }),
  },

  label: ({ address }) => address.canonical,

  // a grove has no roster to read: its peers are the clones `phone.contacts get` lists
  lookup: null,
};
