/**
 * .what = does an amend name no field to change: no auth, no body, and no half of a human ask
 * .why = an amend that changes naught is a slip; the amend refuses it before it reads the record
 */
export const isRadioAmendNaught = (input: {
  auth: string | null;
  description: string | null;
  awaitingHuman: string | null;
  askRef: string | null;
}): boolean =>
  [input.auth, input.description, input.awaitingHuman, input.askRef].every(
    (field) => field === null,
  );
