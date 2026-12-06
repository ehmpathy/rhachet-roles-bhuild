import { given, then, when } from 'test-fns';

import { asPhoneKeyrackSetCommand } from './asPhoneKeyrackSetCommand';

const REACH = 'phone://slack=sandpine/member=bert';
const KEY = 'PHONE_SLACK_MEMBER';

const TEST_CASES = [
  ...['os.secure', 'os.direct', 'os.daemon', '1password'].flatMap((vault) => [
    {
      description: `vault ${vault} takes the reach and the plain key`,
      given: { key: KEY, reach: REACH, vault },
      expect: `rhx keyrack set --owner ehmpath --key PHONE_SLACK_MEMBER --env all --org @all --reach ${REACH} --vault ${vault} --mech PERMANENT_VIA_REPLICA`,
    },
  ]),
  {
    description: 'vault aws.params takes no reach, and the key name is scoped',
    given: { key: KEY, reach: REACH, vault: 'aws.params' },
    expect:
      'rhx keyrack set --owner ehmpath --key PHONE_SLACK_MEMBER__sandpine__bert --env all --org @all --vault aws.params --mech PERMANENT_VIA_REPLICA',
  },
  {
    description: 'vault os.envvar takes no reach, and the key name is scoped',
    given: {
      key: 'PHONE_SLACK_CHANNEL',
      reach: 'phone://slack=driftwood/channel=tidepool',
      vault: 'os.envvar',
    },
    expect:
      'rhx keyrack set --owner ehmpath --key PHONE_SLACK_CHANNEL__driftwood__tidepool --env all --org @all --vault os.envvar --mech PERMANENT_VIA_REPLICA',
  },
  {
    description:
      'vault github.secrets takes no reach, and the key name is scoped',
    given: { key: KEY, reach: REACH, vault: 'github.secrets' },
    expect:
      'rhx keyrack set --owner ehmpath --key PHONE_SLACK_MEMBER__sandpine__bert --env all --org @all --vault github.secrets --mech PERMANENT_VIA_REPLICA',
  },
];

describe('asPhoneKeyrackSetCommand', () => {
  given('[case1] each vault and reach', () => {
    TEST_CASES.forEach((thisCase, index) =>
      when(`[t${index}] ${thisCase.description}`, () => {
        then('the command matches', () => {
          expect(asPhoneKeyrackSetCommand(thisCase.given)).toEqual(
            thisCase.expect,
          );
        });
      }),
    );
  });
});
