import { MalfunctionError } from 'helpful-errors';

import type { PhoneContext } from '@src/domain.operations/phone/PhoneContext';

/**
 * .what = a fake keyrack read over a fixed set of keys, each at an optional reach
 * .why = a fake (not a mock) of `keyrack.get`: a test names which keys are set and on which vault,
 *        and every other read answers absent, as the real keyrack does
 *
 * .note = each value here is a fake of the real shape, never a live credential
 * .note = `relockAfterReads: n` lets the first n reads answer, then every read throws, as a keyrack
 *         that relocked mid-send would
 * .note = `lockedKeys` names keys whose every read answers `status: 'locked'`, as the real keyrack
 *         sdk does for a key whose vault is locked
 */
export const genPhoneKeyrackFake = (input: {
  keys: { key: string; reach: string | null; secret: string; vault: string }[];
  relockAfterReads?: number;
  lockedKeys?: string[];
}): { keyrackGet: PhoneContext['keyrackGet']; reads: string[] } => {
  // .note = deliberate mutation: each read is logged in order, so a test sees which places were tried
  const reads: string[] = [];
  const get = async (call: {
    for: { key: string };
    reach?: string;
  }): Promise<unknown> => {
    if (
      input.relockAfterReads !== undefined &&
      reads.length >= input.relockAfterReads
    )
      throw new MalfunctionError('the keyrack relocked mid-send');
    reads.push(`${call.for.key}@${call.reach ?? ''}`);
    if (input.lockedKeys?.includes(call.for.key))
      return { attempt: { status: 'locked' } };
    const found = input.keys.find(
      (one) =>
        one.key === call.for.key && (one.reach ?? undefined) === call.reach,
    );
    if (!found) return { attempt: { status: 'absent' } };
    return {
      attempt: {
        status: 'granted',
        grant: {
          key: { secret: found.secret },
          source: { vault: found.vault },
        },
      },
    };
  };
  // .note = the keyrack sdk's generic signature cannot be met by a plain fake; the shape read is the
  //         one `genPhoneAuthKey` reads
  return {
    keyrackGet: get as unknown as PhoneContext['keyrackGet'],
    reads,
  };
};
