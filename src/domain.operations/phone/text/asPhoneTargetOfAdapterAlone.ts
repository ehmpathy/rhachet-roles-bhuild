import type { PhoneAddressOfAdapter } from '@src/domain.objects/phone/PhoneAddressOfAdapter';
import type { PhoneGroup } from '@src/domain.objects/phone/PhoneGroup';

import type { PhoneTarget } from '../address/asPhoneTargetFromInput';
import { genPhoneRefusal } from '../render/genPhoneRefusal';

/**
 * .what = the one adapter target of a send, or null when every target is a grove peer
 * .why = an adapter text settles in the call and rides no group, so it must go alone; a mix of
 *        a human and a clone in one send is refused before any record is written
 */
export const asPhoneTargetOfAdapterAlone = (input: {
  targets: PhoneTarget[];
  group: PhoneGroup | null;
}): {
  adapter: Exclude<PhoneTarget['adapter'], 'grove'>;
  address: PhoneAddressOfAdapter;
} | null => {
  // the first target that is no grove peer; none means every target is a clone
  const found = input.targets.find((target) => target.adapter !== 'grove');
  if (!found || found.adapter === 'grove') return null;
  const first = { adapter: found.adapter, address: found.address };
  const addressOfMany = first.adapter.asAddressOfMany({
    root: first.address.root,
  });
  if (input.targets.length > 1 || input.group)
    throw genPhoneRefusal({
      vibe: 'bummer, a human gets their own text',
      headline: `a text to ${first.address.canonical} goes alone, with no clone or group beside it`,
      nodes: [
        { text: 'send one text per human: --into <their address>' },
        ...(addressOfMany
          ? [{ text: `many readers? use: --into ${addressOfMany}` }]
          : []),
        {
          text: 'send the clones or the group their own text: --into <clone or group>',
        },
      ],
    });
  return first;
};
