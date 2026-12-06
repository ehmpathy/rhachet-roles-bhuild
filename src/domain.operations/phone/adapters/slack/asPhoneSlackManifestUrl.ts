/**
 * .what = the slack link that opens "create an app" with the phone's manifest filled in
 * .why = a new org reaches its first send by the guided setup alone; a prefilled manifest saves
 *        the human every scope and toggle by hand, and gets each one right
 *
 * .note = bot scopes, each for one leg:
 *         - send: chat:write (post), im:write (open a dm)
 *         - replies: im:history (read a dm's last post; F40)
 *         - lookup: users:read, channels:read (list members and channels; F44)
 * .note = no channel read: a channel is for posts only [i007], so the app asks for no
 *         `channels:history` and hears no `message.channels`. no channel's traffic reaches a grove
 * .note = replies ride socket mode: the grove daemon dials out to slack, so a grove needs no public
 *         endpoint; slack pushes `message.im` over that socket. the messages tab takes typed lines,
 *         so a human can answer in the dm
 * .note = a manifest can not carry an icon; its water-blue background frames the 💧 the human
 *         uploads in the guide, the dispatcher's own mark
 */
export const asPhoneSlackManifestUrl = (input: { appName: string }): string => {
  const manifest = {
    display_information: {
      name: input.appName,
      description: 'texts from the bhuild phone',
      background_color: '#1d6fa5',
    },
    features: {
      app_home: {
        home_tab_enabled: false,
        messages_tab_enabled: true,
        messages_tab_read_only_enabled: false,
      },
      bot_user: { display_name: input.appName, always_online: false },
    },
    oauth_config: {
      scopes: {
        bot: [
          'chat:write',
          'im:write',
          'im:history',
          'users:read',
          'channels:read',
        ],
      },
    },
    settings: {
      event_subscriptions: { bot_events: ['message.im'] },
      org_deploy_enabled: false,
      socket_mode_enabled: true,
      token_rotation_enabled: false,
    },
  };
  return `https://api.slack.com/apps?new_app=1&manifest_json=${encodeURIComponent(JSON.stringify(manifest))}`;
};
