import { MalfunctionError } from 'helpful-errors';

import type { SdkSlack } from '@src/access/sdks/sdkSlack';
import type { PhoneCredential } from '@src/domain.objects/phone/PhoneCredential';
import type { PhoneEmitOutcome } from '@src/domain.objects/phone/PhoneEmitOutcome';

import { asPhoneSlackAddressString } from './asPhoneSlackAddressString';
import { asPhoneSlackEmitOutcome } from './asPhoneSlackEmitOutcome';
import { asPhoneSlackTextEscaped } from './asPhoneSlackTextEscaped';
import { PHONE_SLACK_LIMITS } from './PHONE_SLACK_LIMITS';
import type { PhoneSlackAddress } from './PhoneSlackAddress';

/**
 * .what = posts one text to a slack member or channel, or in the thread of an earlier one
 * .why = the emit and the reply are one post that differs only by its thread; the token and the
 *        member or channel id arrive already read from the keyrack, so the only call that can
 *        throw here is the post itself, and only that one may have landed
 *
 * .note = the send gate refuses a send that lacks a credential, with the command that sets it, so
 *         an absent role here is a defect of the caller and throws a malfunction
 */
export const setPhoneSlackPost = async (
  input: {
    address: PhoneSlackAddress;
    what: string;
    self: string;
    threadExid: string | null;
    credentials: PhoneCredential[];
  },
  context: { sdk: SdkSlack },
): Promise<PhoneEmitOutcome> => {
  // the token proves the app; the id names where the text goes
  const token = input.credentials.find((one) => one.role === 'bearer');
  if (!token)
    throw new MalfunctionError('no bearer credential reached the slack post', {
      address: input.address,
    });
  const target = input.credentials.find((one) => one.role === 'target');
  if (!target)
    throw new MalfunctionError('no target credential reached the slack post', {
      address: input.address,
    });

  // escape the text, with the sender's address on its own line, so the human knows which seat wrote
  const text = asPhoneSlackTextEscaped({
    text: `${input.what}\n— ${input.self}`,
  });

  // refuse, before any call, a text the escape grew past what slack takes
  if (text.length > PHONE_SLACK_LIMITS.postTextCharsMax)
    return {
      fate: 'REFUSED',
      reason: `slack takes at most ${PHONE_SLACK_LIMITS.postTextCharsMax} chars per post; this one, escaped, has ${text.length}`,
      fix: 'shorten the text, or split it into two; each `&`, `<`, and `>` counts as four or five chars',
      isIdWrong: false,
    };

  // post
  const outcome = await context.sdk.postMessage({
    token: token.secret,
    channel: target.secret,
    text,
    threadTs: input.threadExid,
  });
  return asPhoneSlackEmitOutcome({
    outcome,
    workspace: input.address.workspace,
    address: asPhoneSlackAddressString({ address: input.address }),
  });
};
