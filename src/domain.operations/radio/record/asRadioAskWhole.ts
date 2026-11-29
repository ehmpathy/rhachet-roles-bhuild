import { ConstraintError, UnexpectedCodePathError } from 'helpful-errors';

import { isRadioAskWhole } from './isRadioAskWhole';

/**
 * .what = the ask an amend sets, cast whole: both halves named, or neither
 * .why = the stop reminder lets a stale record pass only when it names the human it waits on AND the
 *        ask sent to them; half an ask, or a blank half, tells it naught it can trust
 */
export const asRadioAskWhole = (input: {
  key: string;
  awaitingHuman: string | null;
  askRef: string | null;
}): { awaitingHuman: string | null; askRef: string | null } => {
  // neither: the amend leaves the ask as it was
  if (input.awaitingHuman === null && input.askRef === null)
    return { awaitingHuman: null, askRef: null };

  // whole, by the one rule the stop reminder reads too
  if (isRadioAskWhole(input))
    return { awaitingHuman: input.awaitingHuman, askRef: input.askRef };

  // else name which half is wrong; a blank half is a slip, never a clear
  if (input.awaitingHuman !== null && input.awaitingHuman.trim() === '')
    throw new ConstraintError(
      [
        '--awaiting-human is empty',
        '   ├─ why: a blank name tells the stop reminder naught it can trust',
        '   └─ fix: name the human the record waits on (e.g. commander)',
        `      rhx radio.task.queue set --uuid ${input.key} --awaiting-human <who> --ask <ref>`,
      ].join('\n'),
    );
  if (input.askRef !== null && input.askRef.trim() === '')
    throw new ConstraintError(
      [
        '--ask is empty',
        '   ├─ why: a blank ref tells the stop reminder naught it can trust',
        '   └─ fix: pass the ref of the ask sent (a bulletin, an issue url, a message id)',
        `      rhx radio.task.queue set --uuid ${input.key} --awaiting-human <who> --ask <ref>`,
      ].join('\n'),
    );

  // a human with no ask
  if (input.askRef === null)
    throw new ConstraintError(
      [
        `--awaiting-human ${input.awaitingHuman} needs --ask <ref>`,
        '   ├─ why: a human named with no ask tells the stop reminder naught it can trust',
        `   └─ fix: add the ref of the ask sent to ${input.awaitingHuman} (a bulletin, an issue url, a message id)`,
        `      rhx radio.task.queue set --uuid ${input.key} --awaiting-human ${input.awaitingHuman} --ask <ref>`,
      ].join('\n'),
    );

  // an ask with no human
  if (input.awaitingHuman === null)
    throw new ConstraintError(
      [
        `--ask ${input.askRef} needs --awaiting-human <who>`,
        '   ├─ why: an ask with no human named tells the stop reminder naught it can trust',
        '   └─ fix: name the human the ask was sent to',
        `      rhx radio.task.queue set --uuid ${input.key} --awaiting-human <who> --ask ${input.askRef}`,
      ].join('\n'),
    );

  // a pair neither whole nor named wrong above cannot exist
  throw new UnexpectedCodePathError('an ask pair fit no case', {
    key: input.key,
  });
};
