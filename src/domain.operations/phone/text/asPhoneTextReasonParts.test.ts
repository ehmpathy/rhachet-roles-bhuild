import { given, then, when } from 'test-fns';

import { asPhoneTextReasonParts } from './asPhoneTextReasonParts';
import { asPhoneTextReasonWithFix } from './asPhoneTextReasonWithFix';

const TEST_CASES = [
  {
    description: 'a reason with a fix splits back into both',
    given: {
      reason: 'slack said not_in_channel',
      fix: 'invite the app to #releases',
    },
    expect: {
      what: 'slack said not_in_channel',
      fix: 'invite the app to #releases',
    },
  },
  {
    description: 'a far end reason that contains the separator stays whole',
    given: { reason: 'slack said a; fix: b', fix: 'rerun' },
    expect: { what: 'slack said a; fix: b', fix: 'rerun' },
  },
];

describe('asPhoneTextReasonParts', () => {
  given('[case1] each reason joined with a fix', () => {
    TEST_CASES.forEach((thisCase, index) =>
      when(`[t${index}] ${thisCase.description}`, () => {
        then('the parts match', () => {
          const joined = asPhoneTextReasonWithFix(thisCase.given);
          expect(asPhoneTextReasonParts({ reason: joined })).toEqual(
            thisCase.expect,
          );
        });
      }),
    );
  });

  given('[case2] a reason with no fix', () => {
    when('[t0] the parts are read', () => {
      then('it reads as the what alone', () => {
        expect(
          asPhoneTextReasonParts({ reason: 'network: no answer' }),
        ).toEqual({
          what: 'network: no answer',
          fix: null,
        });
      });
    });
  });
});
