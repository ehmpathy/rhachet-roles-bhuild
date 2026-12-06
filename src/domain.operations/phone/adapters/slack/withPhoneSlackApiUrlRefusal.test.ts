import { getError, given, then, when } from 'test-fns';

import { genSdkSlackLazy } from '@src/access/sdks/genSdkSlackLazy';
import { isPhoneRefusal } from '@src/domain.operations/phone/render/isPhoneRefusal';

import { withPhoneSlackApiUrlRefusal } from './withPhoneSlackApiUrlRefusal';

describe('withPhoneSlackApiUrlRefusal', () => {
  given('[case1] a slack sdk whose api url names a foreign host', () => {
    const sdk = withPhoneSlackApiUrlRefusal({
      sdk: genSdkSlackLazy({
        apiUrl: 'https://reef.example/api',
        timeoutMs: 1_000,
      }),
    });

    when('[t0] a slack call is first made', () => {
      then(
        'it refuses as a phone refusal, with the url and the fix as branches',
        async () => {
          const error = await getError(sdk.authTest({ token: 'xoxb-demo' }));
          expect(isPhoneRefusal(error)).toEqual(true);
          expect(error.message).toEqual(
            [
              '✋ ConstraintError: the slack api url must be https://slack.com/api or a loopback test server',
              '   ├─ apiUrl: https://reef.example/api',
              '   └─ fix: unset PHONE_SLACK_API_URL',
            ].join('\n'),
          );
        },
      );
    });

    when('[t1] the socket is opened', () => {
      then('it refuses the same way, as a sync throw', () => {
        const error = (() => {
          try {
            sdk.openSocket({
              url: 'wss://wss.slack.com/x',
              onFrame: () => {},
              onClose: () => {},
            });
            return null;
          } catch (thrown) {
            return thrown;
          }
        })();
        expect(isPhoneRefusal(error)).toEqual(true);
      });
    });
  });

  given('[case2] a slack sdk whose api url is not a url', () => {
    const sdk = withPhoneSlackApiUrlRefusal({
      sdk: genSdkSlackLazy({ apiUrl: 'slack dot com', timeoutMs: 1_000 }),
    });

    when('[t0] a slack call is first made', () => {
      then('it refuses by name, with the fix', async () => {
        const error = await getError(
          sdk.usersList({ token: 'xoxb-demo', cursor: null }),
        );
        expect(isPhoneRefusal(error)).toEqual(true);
        expect(error.message).toContain('the slack api url is not a url');
        expect(error.message).toContain('└─ fix: unset PHONE_SLACK_API_URL');
      });
    });
  });
});
