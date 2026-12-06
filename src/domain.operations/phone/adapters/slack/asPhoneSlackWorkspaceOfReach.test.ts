import { given, then, when } from 'test-fns';

import { asPhoneSlackWorkspaceOfReach } from './asPhoneSlackWorkspaceOfReach';

const TEST_CASES = [
  {
    description: 'a slack root reach yields its workspace',
    given: { reach: 'phone://slack=sandpine' },
    expect: { output: 'sandpine' },
  },
];

describe('asPhoneSlackWorkspaceOfReach', () => {
  given('[case1] each reach', () => {
    TEST_CASES.forEach((thisCase, index) =>
      when(`[t${index}] ${thisCase.description}`, () => {
        then('the workspace matches', () => {
          expect(asPhoneSlackWorkspaceOfReach(thisCase.given)).toEqual(
            thisCase.expect.output,
          );
        });
      }),
    );
  });
});
