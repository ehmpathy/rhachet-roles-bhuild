import type { SdkSlack } from '@src/access/sdks/sdkSlack';

import { asPhoneAddressParts } from '../../address/asPhoneAddressParts';

/**
 * .what = the words a human sees in slack under a dm line that reached no seat
 * .why = a dm line is always meant for a seat; with no answer, the human would wait on a reply
 *        that never comes
 */
export const PHONE_SLACK_NOTICE_OF_UNROUTED =
  'no seat heard this line. to reach a seat, reply in the thread of its text.';

/**
 * .what = the words a human sees in slack under a fresh dm line a seat took
 * .why = a fresh line goes to the seat of the app's last post in the dm (F40); where two seats
 *        text one human, that may not be the seat he meant, so the notice names it, and the way
 *        to choose another
 */
export const asPhoneSlackNoticeOfHeard = (input: { seat: string }): string =>
  `heard by ${asPhoneSlackSeatName({ seat: input.seat })}. to answer another seat, reply in the thread of its text.`;

/**
 * .what = a seat as a human in slack reads it: its clone slug first, then its tree
 * .why = a human knows the seat by its slug (`foreman`), never by its machine address; the tree
 *        keeps two seats with one slug apart. an address with no clone part reads as it is
 */
const asPhoneSlackSeatName = (input: { seat: string }): string => {
  const parts = asPhoneAddressParts({ raw: input.seat });
  const clone = parts.find((part) => part.key === 'clone')?.value;
  const tree = parts.find((part) => part.key === 'tree')?.value;
  if (!clone) return input.seat;
  if (!tree) return clone;
  return `${clone}, in tree ${tree}`;
};

/**
 * .what = answers a human's dm line, in its own thread, with a notice of where it went
 * .why = a line whose fate the human can not see is a lost word or a misread one; the notice tells
 *        him at once, in the place he wrote, which seat heard it, or that none did
 *
 * .note = only a dm gets a notice: a channel line reaches no seat [i007], and a notice there
 *         would be noise
 * .note = the notice is the bot's own post, which the receiver skips, so it never routes nor loops
 * .note = a notice slack does not take is logged by ids alone; the line was already handled, so a
 *         throw here would only make slack send it again
 */
export const setPhoneSlackNotice = async (
  input: { reach: string; channel: string; exid: string; text: string },
  context: { sdk: SdkSlack; token: string; log?: (line: string) => void },
): Promise<{ isPosted: boolean }> => {
  const posted = await context.sdk.postMessage({
    token: context.token,
    channel: input.channel,
    text: input.text,
    threadTs: input.exid,
  });
  if (posted.kind === 'OK') return { isPosted: true };
  context.log?.(
    `inbound notice not posted: adapter=slack reach=${input.reach} channel=${input.channel} exid=${input.exid} kind=${posted.kind}`,
  );
  return { isPosted: false };
};
