import { ConstraintError, MalfunctionError } from 'helpful-errors';

import type { PhoneAddress } from '@src/domain.objects/phone/PhoneAddress';
import type { PhoneTextRecord } from '@src/domain.objects/phone/PhoneTextRecord';

import { asPhoneAddressFromRecord } from '../address/asPhoneAddressFromRecord';

/**
 * .what = the `to` and `from` of one offered entry, parsed once; or the fault of the first that fails
 * .why = an entry a grove wrote can carry any string; a take that throws on a bad address leaves the
 *        entry unacked and offered again for the life of the tether, and its sender reads QUEUED with
 *        no cause. a fault named here turns it into an unreadable entry, logged with its cause
 * .note = only the address parser's own refusals are read as a fault; any other error is thrown
 */
export const asPhoneAddressesOfEntry = (input: {
  record: Pick<PhoneTextRecord, 'to' | 'from'>;
  groveSelf: string;
}):
  | { to: PhoneAddress; from: PhoneAddress; fault: null }
  | { to: null; from: null; fault: string } => {
  const toOrFault = asAddressOrFault({
    raw: input.record.to,
    groveSelf: input.groveSelf,
  });
  if (typeof toOrFault === 'string')
    return { to: null, from: null, fault: `bad to address: ${toOrFault}` };
  const fromOrFault = asAddressOrFault({
    raw: input.record.from,
    groveSelf: input.groveSelf,
  });
  if (typeof fromOrFault === 'string')
    return { to: null, from: null, fault: `bad from address: ${fromOrFault}` };
  return { to: toOrFault, from: fromOrFault, fault: null };
};

/**
 * .what = one record address, parsed; or the first line of the parser's refusal
 */
const asAddressOrFault = (input: {
  raw: string;
  groveSelf: string;
}): PhoneAddress | string => {
  try {
    return asPhoneAddressFromRecord(input);
  } catch (error) {
    if (error instanceof ConstraintError || error instanceof MalfunctionError)
      return error.message.split('\n')[0] ?? 'unparseable';
    throw error;
  }
};
