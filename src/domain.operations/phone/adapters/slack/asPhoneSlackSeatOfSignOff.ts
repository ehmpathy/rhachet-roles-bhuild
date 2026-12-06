import { PhoneAddress } from '@src/domain.objects/phone/PhoneAddress';

/**
 * the last line of each post the app sends: an em dash, a space, then the seat's full address
 * (setPhoneSlackPost); slack may wrap a link-shaped value in angle brackets
 */
const SIGN_OFF =
  /\n— <?phone:\/\/grove=([A-Za-z0-9][A-Za-z0-9._-]*)\/tree=([A-Za-z0-9][A-Za-z0-9._-]*)\/clone=([A-Za-z0-9][A-Za-z0-9._-]*)>?\s*$/;

/**
 * .what = the seat a slack post signed off as, read from the post's own last line; null if none
 * .why = a reply may reach any grove's socket. the post it answers names its seat in full, so the
 *        grove that hears the reply knows where to relay it with no register of seats
 *        (define.phone-reply-relay)
 *
 * .note = null for a post with no sign-off (a notice, or a post of another app), never a guess
 * .note = only the app's own post is read, and only the app may edit it, so no human can point a
 *         reply at another seat by an edit of this line
 */
export const asPhoneSlackSeatOfSignOff = (input: {
  text: string;
}): PhoneAddress | null => {
  const found = SIGN_OFF.exec(input.text);
  if (!found) return null;
  const [, grove, tree, clone] = found;
  if (!grove || !tree || !clone) return null;
  return new PhoneAddress({ grove, tree, clone });
};
