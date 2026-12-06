import { PHONE_TEXT_REASON_FIX_SEPARATOR } from './PHONE_TEXT_REASON_FIX_SEPARATOR';

/**
 * .what = a reason with its fix joined on: `<reason>; fix: <fix>`
 * .why = the stored record has one `reason` field; the fix rides in it to the render
 */
export const asPhoneTextReasonWithFix = (input: {
  reason: string;
  fix: string;
}): string => `${input.reason}${PHONE_TEXT_REASON_FIX_SEPARATOR}${input.fix}`;
