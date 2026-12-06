import { asPhoneAuthGenCommand } from '@src/domain.operations/phone/auth/asPhoneAuthGenCommand';
import { asPhoneAuthReachOfRoot } from '@src/domain.operations/phone/auth/asPhoneAuthReachOfRoot';
import { asPhoneAuthSetCommand } from '@src/domain.operations/phone/auth/asPhoneAuthSetCommand';

import { PHONE_SLACK_APP_NAME } from './PHONE_SLACK_APP_NAME';

/**
 * .what = the fix line for one of slack's error words, in the human's terms
 * .why = slack refuses with a terse code; the seat and the human need the next move, not the code
 *
 * .note = an error word not listed reads as a generic fix that names the word, so a new slack
 *         error is still loud and still names what to look up
 * .note = `key` is the token the call presented (the bot token for a post or a read, the app
 *         token for a socket open), so a token fix names the one key to rotate
 */
export const asPhoneSlackFixOfError = (input: {
  error: string;
  workspace: string;
  key: string;
  address?: string | null;
}): string => {
  // an own key only, so a word like `constructor` is never read off the prototype
  const fix = Object.keys(FIX_OF_ERROR).includes(input.error)
    ? FIX_OF_ERROR[input.error]
    : undefined;
  if (fix)
    return fix({
      workspace: input.workspace,
      key: input.key,
      address: input.address ?? null,
    });
  return `slack said ${input.error}; see https://api.slack.com/methods/chat.postMessage#errors`;
};

const asReachOfWorkspace = (input: { workspace: string }): string =>
  asPhoneAuthReachOfRoot({ adapter: 'slack', root: input.workspace });

const asSetTokenCommand = (input: { workspace: string; key: string }): string =>
  asPhoneAuthSetCommand({
    reach: asReachOfWorkspace(input),
    key: input.key,
  });

const FIX_OF_ERROR: Record<
  string,
  (input: { workspace: string; key: string; address: string | null }) => string
> = {
  invalid_auth: ({ workspace, key }) =>
    `the token is not valid; a human reruns: ${asSetTokenCommand({ workspace, key })}`,
  not_authed: ({ workspace }) =>
    `no token reached slack; a human runs: ${asPhoneAuthGenCommand({ reach: asReachOfWorkspace({ workspace }), vault: null })}`,
  token_revoked: ({ workspace, key }) =>
    `the token was revoked; reinstall the app, then: ${asSetTokenCommand({ workspace, key })}`,
  account_inactive: ({ workspace, key }) =>
    `the app's account is inactive; reinstall the app, then: ${asSetTokenCommand({ workspace, key })}`,
  missing_scope: () =>
    'the app lacks a scope; recreate it from the phone manifest that `rhx phone.auth gen` prints, or add the scopes that manifest lists under oauth & permissions, then reinstall it',
  channel_not_found: () =>
    'slack knows no member or channel by that id; recheck the id, then rerun phone.contacts set',
  not_in_channel: () =>
    `the app is not in that channel; in slack, type /invite @${PHONE_SLACK_APP_NAME} in the channel`,
  is_archived: () => 'that channel is archived; unarchive it, or use another',
  messages_tab_disabled: () =>
    "the app's messages tab is off; in the app's settings, turn on app home > messages tab, and clear its read-only box so a human can reply",
  cannot_dm_bot: () => 'that id is a bot; a member id starts with U',
  user_not_found: () =>
    'slack knows no member by that id; a member id starts with U',
  user_disabled: ({ address }) =>
    `that member is deactivated in slack, so the id is right and is kept; drop the contact: rhx phone.contacts del --address ${address ?? '<address>'} --for @:<clone>, or ask a slack admin to reactivate the member`,
  msg_too_long: () => 'the text is too long for slack; split it into two',
  no_text: () => 'the text is empty',
};
