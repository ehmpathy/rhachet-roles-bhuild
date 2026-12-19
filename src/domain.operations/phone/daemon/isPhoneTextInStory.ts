import { type IsoTimeStamp, toMillisecondsSinceEpoch } from 'iso-time';

import type { RhachetCloneStoryTurn } from '@src/access/sdks/sdkRhachetClone';
import type { PhoneTextRecord } from '@src/domain.objects/phone/PhoneTextRecord';

import { asPhoneTextSaidHeader } from '../render/asPhoneTextSaidHeader';

/**
 * .what = does the receiver's story prove this text landed: a user turn, written since the say
 *         began, whose first line is the text's own header
 * .why = rhachet's say verdict reads a short window, so a text the receiver took can read
 *        `absent`; the turn the text became is the proof that outlasts the window
 *
 * .note = only `in` turns count: a reply that quotes the header is the receiver's words, never
 *         the proof
 * .note = the alias is 8 hex, so two texts in one long story can share it; only turns at or after
 *         the say began count, and a turn with no stamp is skipped. each choice errs toward
 *         FAULTED, today's answer, never toward a false DELIVERED
 * .note = the match is the whole first line, so a header that is a prefix of another (a text and
 *         a reply to it) never stands in for it, and a later turn that quotes the header below its
 *         own (a forward) never proves the earlier text. it rests on rhachet records a said text
 *         as its turn verbatim, header first, as `asPhoneTextSaid` writes it
 */
export const isPhoneTextInStory = (input: {
  story: RhachetCloneStoryTurn[];
  record: Pick<PhoneTextRecord, 'uuid' | 'from' | 're' | 'group'>;
  saidSince: IsoTimeStamp;
}): boolean => {
  const header = asPhoneTextSaidHeader({ record: input.record });
  const sinceMs = toMillisecondsSinceEpoch(input.saidSince);
  return input.story.some(
    (turn) =>
      turn.direction === 'in' &&
      turn.at !== null &&
      toMillisecondsSinceEpoch(turn.at) >= sinceMs &&
      asFirstLine({ text: turn.text }) === header,
  );
};

/**
 * .what = the text up to its first line break
 */
const asFirstLine = (input: { text: string }): string =>
  input.text.split('\n')[0] ?? '';
