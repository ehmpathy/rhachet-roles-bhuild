import { HelpfulError } from 'helpful-errors';

import { asErrorCode } from '@src/infra/errors/asErrorCode';

/**
 * .what = is this throw a fault the phone may absorb (settle, rest, retry), or a defect to rethrow?
 * .why = the one allowlist every phone catch reads: a system error (fs, network — it carries a
 *        `code`) or a named refusal of our own (a HelpfulError) is a fault of one tree, receiver,
 *        or send, and must not stop the rest. any other throw (a TypeError, a RangeError) is a
 *        defect in our code, and must fail loud rather than be absorbed or retried forever
 *
 * .note = the code is read off any object: a node system error may come from another realm
 */
export const isPhoneFaultAbsorbable = (input: { error: unknown }): boolean =>
  asErrorCode({ error: input.error }) !== null ||
  input.error instanceof HelpfulError;
