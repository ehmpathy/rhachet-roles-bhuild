import type { PhoneContext } from '../PhoneContext';
import {
  getAllPhoneAuthKeyMarks,
  type PhoneAuthKeyMark,
} from './getAllPhoneAuthKeyMarks';

/**
 * .what = each root it is given, with the mark of each of its keys: set on a vault, locked, or absent
 * .why = a bare `phone.auth get` answers "what is set up here?"; the caller names the roots the
 *        grove has proven, and this reads the keys of each, with no unlock
 *
 * .note = a root proven on another grove, on the camp vault, is not listed; the render names how
 *         to read it by its reach
 */
export const getAllPhoneAuthReachesOfGrove = async (
  input: { reaches: { adapter: string; reach: string }[] },
  context: Pick<PhoneContext, 'keyrackGet' | 'adapters'>,
): Promise<
  {
    reach: string;
    keys: {
      key: string;
      label: string;
      reach: string;
      found: PhoneAuthKeyMark;
    }[];
  }[]
> => {
  const reaches: {
    reach: string;
    keys: {
      key: string;
      label: string;
      reach: string;
      found: PhoneAuthKeyMark;
    }[];
  }[] = [];
  // .note = deliberate mutation: one root at a time, so the keyrack daemon is asked in series
  for (const receiver of input.reaches) {
    const adapter = context.adapters[receiver.adapter];
    if (!adapter) continue;
    const keys = await getAllPhoneAuthKeyMarks(
      {
        keys: adapter.auth.keys({ reach: receiver.reach }),
        reach: receiver.reach,
      },
      context,
    );
    reaches.push({ reach: receiver.reach, keys });
  }
  return reaches;
};
