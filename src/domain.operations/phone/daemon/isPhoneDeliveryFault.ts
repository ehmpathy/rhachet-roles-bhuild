import { HelpfulError } from 'helpful-errors';
import { types } from 'util';

/**
 * .what = is this thrown value a fault a delivery may settle and move past
 * .why = a text or a wake whose say faults is settled or left to retry, never thrown, so one bad
 *        seat never halts the daemon. only the two known shapes are: a helpful error from our own
 *        sdks and daos, and a node fs error with an errno code. all else is a defect, and halts
 *        loud, so a tick never re-runs the same bug forever
 *
 * .note = a node fs error may come from another realm, so it is read by shape, not by class
 * .note = a type guard on the input, so a caller that passes its own `{ error }` reads it as an
 *         Error past the check
 */
export const isPhoneDeliveryFault = <TInput extends { error: unknown }>(
  input: TInput,
): input is TInput & { error: Error } => {
  if (input.error instanceof HelpfulError) return true;
  if (!types.isNativeError(input.error)) return false;
  return (
    'code' in input.error &&
    typeof input.error.code === 'string' &&
    input.error.code.startsWith('E')
  );
};
