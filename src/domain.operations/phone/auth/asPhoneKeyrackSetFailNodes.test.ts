import { given, then, when } from 'test-fns';

import { asPhoneKeyrackSetFailNodes } from './asPhoneKeyrackSetFailNodes';

const TEST_CASES = [
  {
    description: 'a set command of a member key',
    given: {
      command:
        'rhx keyrack set --owner ehmpath --key PHONE_SLACK_MEMBER --env all --org @all --reach phone://slack=sandpine/member=bert --vault os.secure --mech PERMANENT_VIA_REPLICA',
    },
    expect: [
      {
        text: 'a host with no keyrack yet? a human, once per host: rhx keyrack init --owner ehmpath',
      },
      {
        text: 'then run it by hand, or this again: rhx keyrack set --owner ehmpath --key PHONE_SLACK_MEMBER --env all --org @all --reach phone://slack=sandpine/member=bert --vault os.secure --mech PERMANENT_VIA_REPLICA',
      },
    ],
  },
  {
    description: 'a set command of a scoped key',
    given: {
      command:
        'rhx keyrack set --owner ehmpath --key PHONE_SLACK_CHANNEL__driftwood__tidepool --env all --org @all --vault aws.params --mech PERMANENT_VIA_REPLICA',
    },
    expect: [
      {
        text: 'a host with no keyrack yet? a human, once per host: rhx keyrack init --owner ehmpath',
      },
      {
        text: 'then run it by hand, or this again: rhx keyrack set --owner ehmpath --key PHONE_SLACK_CHANNEL__driftwood__tidepool --env all --org @all --vault aws.params --mech PERMANENT_VIA_REPLICA',
      },
    ],
  },
];

describe('asPhoneKeyrackSetFailNodes', () => {
  given('[case1] each set command that exited non-zero', () => {
    TEST_CASES.forEach((thisCase, index) =>
      when(`[t${index}] ${thisCase.description}`, () => {
        then('the init advice and the rerun of the command are named', () => {
          expect(asPhoneKeyrackSetFailNodes(thisCase.given)).toEqual(
            thisCase.expect,
          );
        });
      }),
    );
  });
});
