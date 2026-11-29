import type { RadioTaskRecord } from '@src/domain.objects/RadioTaskRecord';

/**
 * .what = does an ask name the human it waits on AND the ask sent to them, each non-blank
 * .why = the one home of the ask-pair rule: the amend refuses any pair this reads as not whole, and
 *        the stop reminder lets a stale record pass only on a pair this reads as whole
 * .note = the shape is the record's own two fields, so a record (or an amend's input) passes as is
 */
export const isRadioAskWhole = (
  input: Pick<RadioTaskRecord, 'awaitingHuman' | 'askRef'>,
): boolean => !!input.awaitingHuman?.trim() && !!input.askRef?.trim();
