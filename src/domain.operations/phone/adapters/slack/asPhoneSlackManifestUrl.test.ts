import { given, then, when } from 'test-fns';

import { asPhoneSlackManifestUrl } from './asPhoneSlackManifestUrl';

describe('asPhoneSlackManifestUrl', () => {
  given('[case1] the phone app name', () => {
    when('[t0] the link is built, and its manifest read back', () => {
      const url = new URL(asPhoneSlackManifestUrl({ appName: 'bhuild phone' }));
      const manifest = JSON.parse(url.searchParams.get('manifest_json') ?? '');

      then('it opens the create-an-app page of slack', () => {
        expect(url.origin).toEqual('https://api.slack.com');
        expect(url.pathname).toEqual('/apps');
        expect(url.searchParams.get('new_app')).toEqual('1');
      });

      then(
        'the bot asks only to send, to read dm replies, and to look up members and channels; it reads no channel',
        () => {
          expect(manifest.oauth_config.scopes.bot).toEqual([
            'chat:write',
            'im:write',
            'im:history',
            'users:read',
            'channels:read',
          ]);
        },
      );

      then(
        'the messages tab is on and takes typed replies, the home tab off',
        () => {
          expect(manifest.features.app_home).toEqual({
            home_tab_enabled: false,
            messages_tab_enabled: true,
            messages_tab_read_only_enabled: false,
          });
        },
      );

      then('the app and its bot carry the name given', () => {
        expect(manifest.display_information.name).toEqual('bhuild phone');
        expect(manifest.features.bot_user.display_name).toEqual('bhuild phone');
      });

      then(
        'the app wears a water-blue background, to frame its 💧 icon',
        () => {
          expect(manifest.display_information.background_color).toEqual(
            '#1d6fa5',
          );
        },
      );

      then(
        'socket mode on, with dm messages alone pushed; no token rotation, no org deploy',
        () => {
          expect(manifest.settings).toEqual({
            event_subscriptions: {
              bot_events: ['message.im'],
            },
            org_deploy_enabled: false,
            socket_mode_enabled: true,
            token_rotation_enabled: false,
          });
        },
      );
    });
  });
});
