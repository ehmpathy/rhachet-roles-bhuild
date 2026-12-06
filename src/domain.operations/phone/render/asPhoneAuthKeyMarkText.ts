import type { PhoneAuthKeyMark } from '../auth/getAllPhoneAuthKeyMarks';

/**
 * .what = the words for one key's mark: set on a vault, locked, or absent
 * .why = both `phone.auth get` renders print a key's mark; one written form keeps them alike
 */
export const asPhoneAuthKeyMarkText = (input: {
  found: PhoneAuthKeyMark;
}): string => {
  if (input.found.mark === 'set') return `set, on ${input.found.vault}`;
  if (input.found.mark === 'locked') return 'locked';
  return 'absent';
};
