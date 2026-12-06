import { HelpfulError } from 'helpful-errors';

/**
 * .what = the class header a helpful error puts before its headline, e.g. `✋ ConstraintError: `
 * .why = the why line names what went wrong; the class is for a log, not for a human's one line
 */
const CLASS_HEADER = /^\S+ \w+Error: /;

/**
 * .what = why a receiver rests, and the fix, as short lines a human reads in `phone.daemon get`
 * .why = the daemon log keeps the whole stack; a human who asks whether replies are heard needs the
 *        headline and the command that cures it, never a stack
 *
 * .note = a helpful error's headline is its message with no metadata, and its fix is its `hint`; any
 *         other throw shows its message alone, and names no fix
 * .note = no secret reaches here: a phone error names a key and a command, never a key's value
 */
export const asPhoneReceiverRestReason = (input: {
  error: unknown;
}): { why: string; fix: string | null } => {
  // a helpful error: the bare headline, and its hint as the fix
  if (input.error instanceof HelpfulError) {
    const hint: unknown = input.error.metadata?.hint;
    return {
      why: input.error
        .redact(['metadata', 'cause'])
        .message.replace(CLASS_HEADER, ''),
      fix: typeof hint === 'string' ? hint : null,
    };
  }

  // any other throw: its message, with no fix to name
  if (input.error instanceof Error)
    return { why: input.error.message, fix: null };
  return { why: String(input.error), fix: null };
};
