import { given, then, when } from 'test-fns';

import { asPhoneKeyrackDelCommand } from './asPhoneKeyrackDelCommand';

const REACH = 'phone://slack=sandpine/member=bert';
const KEY = 'PHONE_SLACK_MEMBER';

const TEST_CASES = [
  ...['os.secure', 'os.direct', 'os.daemon', '1password'].flatMap((vault) => [
    {
      description: `vault ${vault} removes at the reach, by the plain key`,
      given: { key: KEY, reach: REACH, vault },
      expect: `rhx keyrack del --owner ehmpath --key PHONE_SLACK_MEMBER --env all --org @all --reach ${REACH}`,
    },
  ]),
  {
    description:
      'vault aws.params removes by the scoped key name, with no reach',
    given: { key: KEY, reach: REACH, vault: 'aws.params' },
    expect:
      'rhx keyrack del --owner ehmpath --key PHONE_SLACK_MEMBER__sandpine__bert --env all --org @all',
  },
  {
    description:
      'vault os.envvar removes by the scoped key name, with no reach',
    given: {
      key: 'PHONE_SLACK_CHANNEL',
      reach: 'phone://slack=driftwood/channel=tidepool',
      vault: 'os.envvar',
    },
    expect:
      'rhx keyrack del --owner ehmpath --key PHONE_SLACK_CHANNEL__driftwood__tidepool --env all --org @all',
  },
  {
    description:
      'vault github.secrets removes by the scoped key name, with no reach',
    given: { key: KEY, reach: REACH, vault: 'github.secrets' },
    expect:
      'rhx keyrack del --owner ehmpath --key PHONE_SLACK_MEMBER__sandpine__bert --env all --org @all',
  },
];

describe('asPhoneKeyrackDelCommand', () => {
  given('[case1] each vault and reach', () => {
    TEST_CASES.forEach((thisCase, index) =>
      when(`[t${index}] ${thisCase.description}`, () => {
        then('the command matches', () => {
          expect(asPhoneKeyrackDelCommand(thisCase.given)).toEqual(
            thisCase.expect,
          );
        });
      }),
    );
  });
});
