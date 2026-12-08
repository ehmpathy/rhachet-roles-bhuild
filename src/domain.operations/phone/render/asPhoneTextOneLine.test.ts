import { given, then, when } from 'test-fns';

import { asPhoneTextOneLine } from './asPhoneTextOneLine';

const TEST_CASES = [
  {
    description: 'words with no break stay as they are',
    given: { what: 'is the swell report up?' },
    expect: { line: 'is the swell report up?' },
  },
  {
    description: 'each break shows as a visible mark',
    given: { what: 'tide chart is in\nboards are waxed\nsee you at 6' },
    expect: { line: 'tide chart is in ⏎ boards are waxed ⏎ see you at 6' },
  },
  {
    description: 'a blank line between paragraphs keeps both marks',
    given: { what: 'one\n\ntwo' },
    expect: { line: 'one ⏎  ⏎ two' },
  },
];

describe('asPhoneTextOneLine', () => {
  TEST_CASES.forEach((thisCase, index) =>
    given(`[case${index + 1}] ${thisCase.description}`, () => {
      when('[t0] the words are rendered on one line', () => {
        then('no break is lost, and none remains', () => {
          const line = asPhoneTextOneLine(thisCase.given);
          expect(line).toEqual(thisCase.expect.line);
          expect(line).not.toContain('\n');
        });
      });
    }),
  );
});
