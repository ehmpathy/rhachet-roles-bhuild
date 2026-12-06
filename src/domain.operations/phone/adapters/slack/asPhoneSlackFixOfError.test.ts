import { given, then, when } from 'test-fns';

import { asPhoneSlackFixOfError } from './asPhoneSlackFixOfError';

const TEST_CASES = [
  {
    description:
      'a bad token names the command that sets it anew, for this workspace',
    error: 'invalid_auth',
    expect: {
      contains:
        'rhx phone.auth set --reach phone://slack=sandpine --key PHONE_SLACK_BOT_TOKEN',
    },
  },
  {
    description: 'no token names the guided setup',
    error: 'not_authed',
    expect: {
      contains:
        'rhx phone.auth gen --reach phone://slack=sandpine --vault <vault>',
    },
  },
  {
    description: 'a wrong id says to recheck it',
    error: 'channel_not_found',
    expect: { contains: 'recheck the id' },
  },
  {
    description: 'a channel the app is not in names the invite',
    error: 'not_in_channel',
    expect: { contains: '/invite @bhuild phone' },
  },
  {
    description: 'a lacked scope names the manifest that lists every scope',
    error: 'missing_scope',
    expect: { contains: 'the scopes that manifest lists' },
  },
  {
    description:
      'a disabled messages tab says to turn the tab on, and to clear read-only so a human can reply',
    error: 'messages_tab_disabled',
    expect: { contains: 'clear its read-only box so a human can reply' },
  },
  {
    description: 'an error word not listed is still loud, and names the word',
    error: 'team_added_to_org',
    expect: { contains: 'slack said team_added_to_org' },
  },
];

describe('asPhoneSlackFixOfError', () => {
  TEST_CASES.map((thisCase) =>
    given(thisCase.description, () => {
      when('[t0] the fix is read', () => {
        then('it names the next move', () => {
          expect(
            asPhoneSlackFixOfError({
              error: thisCase.error,
              workspace: 'sandpine',
              key: 'PHONE_SLACK_BOT_TOKEN',
            }),
          ).toContain(thisCase.expect.contains);
        });
      });
    }),
  );
});
