import type { PhoneEmitOutcome } from '@src/domain.objects/phone/PhoneEmitOutcome';

/**
 * .what = whether a post was refused for a wrong contact id, and the outcome a seat reads for it
 * .why = a wrong id is cleared, as a refused hello clears it; the fix then names the command that
 *        asks for the id again, so the seat never resends into an id that will refuse it again
 */
export const asPhoneEmitOutcomeOfIdCleared = (input: {
  outcome: PhoneEmitOutcome;
  rerun: string;
}): { isIdWrong: boolean; outcome: PhoneEmitOutcome } => {
  if (input.outcome.fate !== 'REFUSED' || !input.outcome.isIdWrong)
    return { isIdWrong: false, outcome: input.outcome };
  return {
    isIdWrong: true,
    outcome: {
      ...input.outcome,
      fix: `${input.outcome.fix}; the id was cleared, so a human runs, from his own terminal in this tree, which asks for it again: ${input.rerun}`,
    },
  };
};
