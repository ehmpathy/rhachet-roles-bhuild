import { ConstraintError } from 'helpful-errors';
import { getError, given, then, when } from 'test-fns';

import { genSdkSlackLazy } from '@src/access/sdks/genSdkSlackLazy';

import { getPhoneContextFromEnv } from './getPhoneContextFromEnv';

describe('getPhoneContextFromEnv', () => {
  given('[case1] a malformed PHONE_SLACK_API_URL', () => {
    const env = { PHONE_SLACK_API_URL: 'slack dot com' };

    when('[t0] the context is built', () => {
      then('it builds, so a clone-to-clone text does not break', () => {
        const context = getPhoneContextFromEnv({ env, roster: 'memo' });
        expect(Object.keys(context.adapters)).toContain('grove');
        expect(Object.keys(context.adapters)).toContain('slack');
      });
    });
  });

  given('[case2] a lazy slack sdk with a malformed url', () => {
    const sdk = genSdkSlackLazy({ apiUrl: 'slack dot com', timeoutMs: 1_000 });

    when('[t0] a slack call is first made', () => {
      then('the call refuses, and names the env to unset', async () => {
        const error = await getError(sdk.authTest({ token: 'xoxb-demo' }));
        expect(error).toBeInstanceOf(ConstraintError);
        expect(error.message).toContain('unset PHONE_SLACK_API_URL');
      });
    });
  });
});
