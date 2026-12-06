import { given, then, when } from 'test-fns';

import type { PhoneAuthKeyMark } from '../auth/getAllPhoneAuthKeyMarks';
import { asPhoneAuthKeyMarkText } from './asPhoneAuthKeyMarkText';

const TEST_CASES: {
  description: string;
  given: { found: PhoneAuthKeyMark };
  expect: { text: string };
}[] = [
  {
    description: 'a set key names its vault',
    given: { found: { mark: 'set', vault: 'os.secure' } },
    expect: { text: 'set, on os.secure' },
  },
  {
    description: 'a locked key reads locked',
    given: { found: { mark: 'locked' } },
    expect: { text: 'locked' },
  },
  {
    description: 'an absent key reads absent',
    given: { found: { mark: 'absent' } },
    expect: { text: 'absent' },
  },
];

describe('asPhoneAuthKeyMarkText', () => {
  given('[case1] each mark a key may bear', () => {
    TEST_CASES.forEach((thisCase, index) =>
      when(`[t${index}] ${thisCase.description}`, () => {
        then('the text matches', () => {
          expect(asPhoneAuthKeyMarkText(thisCase.given)).toEqual(
            thisCase.expect.text,
          );
        });
      }),
    );
  });
});
