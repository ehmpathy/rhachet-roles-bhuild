import { ConstraintError } from 'helpful-errors';

import type { PhoneContext } from '../PhoneContext';
import { getAllPhoneKeyAddresses } from './getAllPhoneKeyAddresses';
import { PHONE_KEYRACK } from './PHONE_KEYRACK';

/**
 * .what = the mark of one auth key, as a read sees it with no unlock
 */
export type PhoneAuthKeyMark =
  | { mark: 'absent' }
  | { mark: 'locked' }
  | { mark: 'set'; vault: string };

/**
 * .what = the mark of each key a reach needs: absent, locked, or set on a vault
 * .why = `phone.auth get` is a read: it must never prompt a vault nor unlock one, and a locked
 *        key must read as locked, not as set or absent
 *
 * .note = the value of a set key is read only to learn its vault; it is never returned
 * .note = a key is set at the first place that grants it, locked if any place reads locked and
 *         none grants it, else absent
 */
export const getAllPhoneAuthKeyMarks = async (
  input: { keys: { key: string; label: string }[]; reach: string },
  context: Pick<PhoneContext, 'keyrackGet'>,
): Promise<
  { key: string; label: string; reach: string; found: PhoneAuthKeyMark }[]
> => {
  // .note = deliberate mutation: one key at a time, so the keyrack daemon is asked in series
  const marks: {
    key: string;
    label: string;
    reach: string;
    found: PhoneAuthKeyMark;
  }[] = [];
  for (const one of input.keys) {
    const found = await getOnePhoneAuthKeyMark(
      { key: one.key, reach: input.reach },
      context,
    );
    marks.push({ key: one.key, label: one.label, reach: input.reach, found });
  }
  return marks;
};

/**
 * .what = whether a keyrack read that granted naught was blocked, not merely empty
 * .why = an absent or locked key is a mark the human reads; any other status (a refusal, a
 *        denial) is a wall the human must clear first, so the read stops there
 */
const isPhoneKeyrackReadBlocked = (input: { status: string }): boolean =>
  !['absent', 'locked'].includes(input.status);

/**
 * .what = the mark of one key across every place it may sit
 * .why = a key sits at its reach on one vault, or under a scoped name on another (F24); the
 *        read tries each, and a blocked read is a refusal the human must clear
 */
const getOnePhoneAuthKeyMark = async (
  input: { key: string; reach: string },
  context: Pick<PhoneContext, 'keyrackGet'>,
): Promise<PhoneAuthKeyMark> => {
  const statuses: string[] = [];
  for (const address of getAllPhoneKeyAddresses(input)) {
    const read = await context.keyrackGet({
      for: { key: address.key },
      env: PHONE_KEYRACK.env,
      org: PHONE_KEYRACK.org,
      owner: PHONE_KEYRACK.owner,
      ...(address.reach ? { reach: address.reach } : {}),
    });
    if (read.attempt.status === 'granted')
      return { mark: 'set', vault: String(read.attempt.grant.source.vault) };
    if (isPhoneKeyrackReadBlocked({ status: read.attempt.status }))
      throw new ConstraintError(
        `the keyrack refused ${address.key}: ${read.attempt.status}`,
        { key: address.key, hint: 'run: rhx keyrack status --owner ehmpath' },
      );
    statuses.push(read.attempt.status);
  }
  return statuses.includes('locked') ? { mark: 'locked' } : { mark: 'absent' };
};
