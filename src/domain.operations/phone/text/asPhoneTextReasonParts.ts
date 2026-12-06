import { PHONE_TEXT_REASON_FIX_SEPARATOR } from './PHONE_TEXT_REASON_FIX_SEPARATOR';

/**
 * .what = a stored reason cut back into its what and its fix; fix is null when none rides in it
 * .why = the render shows the why and the fix on two lines, so a seat reads the next move apart
 *
 * .note = the split cuts at the last separator, so a far end's own reason that contains the
 *         separator stays whole in `what`; a fix is the phone's own words and never contains it
 */
export const asPhoneTextReasonParts = (input: {
  reason: string;
}): { what: string; fix: string | null } => {
  const at = input.reason.lastIndexOf(PHONE_TEXT_REASON_FIX_SEPARATOR);
  if (at < 0) return { what: input.reason, fix: null };
  return {
    what: input.reason.slice(0, at),
    fix: input.reason.slice(at + PHONE_TEXT_REASON_FIX_SEPARATOR.length),
  };
};
