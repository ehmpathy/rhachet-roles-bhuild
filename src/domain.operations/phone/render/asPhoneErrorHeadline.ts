/**
 * .what = the one line of an error a thread may hold as a reason: its message, sans class and context
 * .why = a helpful error's message carries its class header and a json block of its context; a
 *        reason sits on one row of a thread, so it keeps the claim alone, and the full error is
 *        logged where a human debugs it
 * .note = a thrown non-Error (a string, a plain object) reads as its String form, so a caller
 *         passes what a catch hands it and never narrows first
 */
export const asPhoneErrorHeadline = (input: { error: unknown }): string => {
  if (!(input.error instanceof Error)) return String(input.error);
  const lineFirst = input.error.message.trim().split('\n')[0] ?? '';
  const headline = lineFirst
    .replace(
      /^\S*\s*(ConstraintError|MalfunctionError|BadRequestError|UnexpectedCodePathError):\s*/,
      '',
    )
    .trim();
  return headline || input.error.name;
};
