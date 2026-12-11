import type { PhoneTextRecord } from '@src/domain.objects/phone/PhoneTextRecord';

import { asPhoneTextAlias } from '../text/asPhoneTextAlias';

/**
 * .what = the first line of a said text: its alias, its sender, and its group or reply tail
 * .why = one owner for the line, so the said text and the daemon's proof of it never drift: the
 *        daemon finds a delivered text in the receiver's story by this exact line
 */
export const asPhoneTextSaidHeader = (input: {
  record: Pick<PhoneTextRecord, 'uuid' | 'from' | 're' | 'group'>;
}): string => {
  const { record } = input;
  const reTail = record.re
    ? ` (re ${asPhoneTextAlias({ uuid: record.re })})`
    : '';
  const groupTail = record.group
    ? ` to group:${asPhoneTextAlias({ uuid: record.group })}`
    : '';
  return `🦫🔔 text ${asPhoneTextAlias({ uuid: record.uuid })} from ${record.from}${groupTail}${reTail}`;
};
