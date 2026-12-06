import { given, then, when } from 'test-fns';

import { asPhoneSlackTextEscaped } from './asPhoneSlackTextEscaped';

const TEST_CASES = [
  {
    description: 'a channel mention is escaped, so it alerts no one',
    given: { text: '<!channel> deploy done' },
    expect: { text: '&lt;!channel&gt; deploy done' },
  },
  {
    description: 'a member mention is escaped',
    given: { text: 'cc <@U0FAKEBERT1>' },
    expect: { text: 'cc &lt;@U0FAKEBERT1&gt;' },
  },
  {
    description: 'a generic type keeps its brackets as text',
    given: { text: 'List<string>' },
    expect: { text: 'List&lt;string&gt;' },
  },
  {
    description: 'an ampersand is escaped',
    given: { text: 'a & b' },
    expect: { text: 'a &amp; b' },
  },
  {
    description: 'a comparison is escaped',
    given: { text: 'a<b' },
    expect: { text: 'a&lt;b' },
  },
  {
    description:
      'an entity already present is escaped once more, never read as an entity',
    given: { text: '&amp;' },
    expect: { text: '&amp;amp;' },
  },
  {
    description: 'plain text is unchanged',
    given: { text: 'the lesson reminders went out' },
    expect: { text: 'the lesson reminders went out' },
  },
  {
    description: 'the sender line dash is unchanged',
    given: { text: 'swell at noon\n— phone://clone=mechanic' },
    expect: { text: 'swell at noon\n— phone://clone=mechanic' },
  },
];

describe('asPhoneSlackTextEscaped', () => {
  given('[case1] each text a seat may send', () => {
    TEST_CASES.forEach((thisCase, index) =>
      when(`[t${index}] ${thisCase.description}`, () => {
        then('the escaped text matches', () => {
          expect(asPhoneSlackTextEscaped(thisCase.given)).toEqual(
            thisCase.expect.text,
          );
        });
      }),
    );
  });
});
