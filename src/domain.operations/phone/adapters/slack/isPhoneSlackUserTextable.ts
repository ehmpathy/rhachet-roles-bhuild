import type { SdkSlackUser } from '@src/access/sdks/sdkSlack';

/**
 * .what = whether a slack user is a person a seat may text
 * .why = a deactivated member reads no dm, and a bot (slackbot too) is no human; a lookup that
 *        listed them would offer contacts no text can reach
 */
export const isPhoneSlackUserTextable = (input: {
  user: SdkSlackUser;
}): boolean =>
  !input.user.isDeleted && !input.user.isBot && input.user.id !== 'USLACKBOT';
