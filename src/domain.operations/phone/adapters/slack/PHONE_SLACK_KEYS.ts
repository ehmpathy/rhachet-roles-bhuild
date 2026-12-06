/**
 * .what = the keyrack names of the slack adapter's keys, and where they live
 * .why = one declaration the setup, the send, and `keyrack.yml` all cite; the values never enter
 *        a tracked file, and neither does a workspace or a person's name
 *
 * .note = each key is scoped by its reach: the token by `phone://slack=<workspace>`, a member's or
 *         channel's id by its full address (see auth/asPhoneKeyAddress for the vault split); the owner and env are
 *         every phone key's, in auth/PHONE_KEYRACK
 */
export const PHONE_SLACK_KEYS = {
  /**
   * .what = the bot user oauth token of the workspace's slack app (`xoxb-…`)
   */
  token: 'PHONE_SLACK_BOT_TOKEN',

  /**
   * .what = the app-level token of the workspace's slack app (`xapp-…`, scope connections:write)
   * .why = socket mode opens with it, so the grove daemon hears replies with no public endpoint (F43)
   */
  app: 'PHONE_SLACK_APP_TOKEN',

  /**
   * .what = the slack member id (`U…`) a member name stands for
   */
  member: 'PHONE_SLACK_MEMBER',

  /**
   * .what = the slack channel id (`C…`) a channel name stands for
   */
  channel: 'PHONE_SLACK_CHANNEL',
} as const;
