import { given, then, when } from 'test-fns';

import { asPhoneSlackWarnOfWorkspace } from './asPhoneSlackWarnOfWorkspace';

const TEST_CASES = [
  {
    description: 'the team name is the reach name',
    given: {
      workspace: 'sandpine',
      team: 'sandpine',
      url: 'https://sandpine.slack.com/',
    },
    expect: { warn: null },
  },
  {
    description:
      'the team name differs in case, the subdomain is the reach name',
    given: {
      workspace: 'sandpine',
      team: 'Sandpine Surf Club',
      url: 'https://sandpine.slack.com/',
    },
    expect: { warn: null },
  },
  {
    description: 'the token is of another workspace',
    given: {
      workspace: 'tidepool',
      team: 'sandpine',
      url: 'https://sandpine.slack.com/',
    },
    expect: {
      warn: '🟡 this reach names tidepool, but the token is of workspace sandpine; if that is wrong, install the app into tidepool and run this again',
    },
  },
  {
    description:
      'the answer has no url, so the team name is compared and named',
    given: { workspace: 'tidepool', team: 'driftwood', url: '' },
    expect: {
      warn: '🟡 this reach names tidepool, but the token is of workspace driftwood; if that is wrong, install the app into tidepool and run this again',
    },
  },
];

describe('asPhoneSlackWarnOfWorkspace', () => {
  given('[case1] each proof slack can give', () => {
    TEST_CASES.forEach((thisCase, index) =>
      when(`[t${index}] ${thisCase.description}`, () => {
        then('the warn matches', () => {
          expect(asPhoneSlackWarnOfWorkspace(thisCase.given)).toEqual(
            thisCase.expect.warn,
          );
        });
      }),
    );
  });
});
