/**
 * .what = the parts of a reason, split on its labels; a reason with no labels is one part
 * .why = a reader renders the suspect, the check, and the cure each on its own line; a part may
 *        carry its own `; `, so the split is on a label, never on every `; `
 */
export const asPhoneTextStallReasonParts = (input: {
  reason: string;
}): string[] => input.reason.split(/; (?=(?:suspect|check|cure): )/);
