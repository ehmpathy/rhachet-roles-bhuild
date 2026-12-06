import type { PhoneTreeClone } from '@src/domain.objects/phone/PhoneTreeClone';

import { getAllPhoneClonesOfName } from './getAllPhoneClonesOfName';

/**
 * .what = the clone a phone verb runs as: the one `--for` names, else the one the shell's serial
 *         names; or the reason none is picked
 * .why = the caller refuses each reason with its own fix, so the pick says which one it is
 *
 * .note = a name that fits no clone is NAME_ABSENT; one that fits two (a short serial) is
 *         NAME_AMBIGUOUS; a serial the roster lacks is SERIAL_ABSENT
 */
export const getOnePhoneCloneOfSelf = (input: {
  clones: PhoneTreeClone[];
  forClone: string | null;
  serial: string | null;
}):
  | { verdict: 'FOUND'; clone: PhoneTreeClone }
  | { verdict: 'NAME_ABSENT' }
  | { verdict: 'NAME_AMBIGUOUS'; named: PhoneTreeClone[] }
  | { verdict: 'SERIAL_ABSENT' } => {
  // the shell's own serial, where no name was given
  if (input.forClone === null) {
    const bySerial = input.clones.find(
      (clone) => clone.serial === input.serial,
    );
    if (!bySerial) return { verdict: 'SERIAL_ABSENT' };
    return { verdict: 'FOUND', clone: bySerial };
  }

  // the name given: exactly one clone must answer it
  const named = getAllPhoneClonesOfName({
    clones: input.clones,
    name: input.forClone,
  });
  const [first] = named;
  if (!first) return { verdict: 'NAME_ABSENT' };
  if (named.length > 1) return { verdict: 'NAME_AMBIGUOUS', named };
  return { verdict: 'FOUND', clone: first };
};
