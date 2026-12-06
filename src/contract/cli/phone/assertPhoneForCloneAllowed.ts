import type { PhoneSelf } from '@src/domain.objects/phone/PhoneSelf';
import { genPhoneRefusal } from '@src/domain.operations/phone/render/genPhoneRefusal';

/**
 * .what = refuses a `--for` seat that is not the caller's own, unless a human asks
 * .why = a clone acts only as itself; a human may name any seat of the tree
 */
export const assertPhoneForCloneAllowed = (input: {
  self: PhoneSelf;
  serialOwn: string | null;
  isHuman: boolean;
}): void => {
  if (input.isHuman) return;
  if (input.serialOwn !== null && input.self.serial === input.serialOwn) return;
  throw genPhoneRefusal({
    vibe: 'bummer, a clone acts only as itself',
    headline: `--for @:${input.self.address.clone} names a seat that is not this clone's own`,
    nodes: [
      { text: 'a clone acts only as itself: drop --for' },
      { text: 'only a human names another seat, from his own terminal' },
    ],
  });
};
