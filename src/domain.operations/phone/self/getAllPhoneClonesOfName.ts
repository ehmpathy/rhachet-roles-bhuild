import type { PhoneTreeClone } from '@src/domain.objects/phone/PhoneTreeClone';

/**
 * .what = the clones on a roster that a name picks out
 * .why = a human names a seat by its slug, its full serial, or the first 8 hex of its serial; more
 *        than one clone may answer a short serial, so the caller decides on the count
 */
export const getAllPhoneClonesOfName = (input: {
  clones: PhoneTreeClone[];
  name: string;
}): PhoneTreeClone[] => {
  const isShortSerial = /^[0-9a-f]{8}$/i.test(input.name);
  return input.clones.filter(
    (clone) =>
      clone.slug === input.name ||
      clone.serial === input.name ||
      (isShortSerial &&
        clone.serial.toLowerCase().startsWith(input.name.toLowerCase())),
  );
};
