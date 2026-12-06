import { given, then, when } from 'test-fns';

import { asPhoneSlackTextEscaped } from './asPhoneSlackTextEscaped';
import { asPhoneSlackTextUnescaped } from './asPhoneSlackTextUnescaped';

describe('asPhoneSlackTextUnescaped', () => {
  given('[case1] slack escapes', () => {
    when('[t0] the three entities are present', () => {
      then('each reads as the human typed it', () => {
        expect(
          asPhoneSlackTextUnescaped({ text: 'reef &amp; tide &lt;3 &gt; 2' }),
        ).toEqual('reef & tide <3 > 2');
      });
    });

    when('[t1] the human typed an entity', () => {
      then('it is not unescaped twice', () => {
        expect(asPhoneSlackTextUnescaped({ text: '&amp;lt;' })).toEqual('&lt;');
      });
    });

    when('[t2] it round trips with the escape', () => {
      then('the words come back byte for byte', () => {
        const text = 'a < b && c > d &lt; e';
        expect(
          asPhoneSlackTextUnescaped({
            text: asPhoneSlackTextEscaped({ text }),
          }),
        ).toEqual(text);
      });
    });
  });

  given('[case2] slack wraps a link or a mention in markup', () => {
    const TEST_CASES = [
      {
        description: 'a pasted bare link reads as the url',
        text: 'see <https://github.com/sandpine/svc-lessons/pull/12>',
        seen: 'see https://github.com/sandpine/svc-lessons/pull/12',
      },
      {
        description:
          'a labeled link reads as the label, with the url beside it',
        text: 'merged <https://github.com/sandpine/svc-lessons/pull/12|the pr>',
        seen: 'merged the pr (https://github.com/sandpine/svc-lessons/pull/12)',
      },
      {
        description: 'a link slack labeled with its own host reads as the url',
        text: '<https://sandpine.example.com|sandpine.example.com>',
        seen: 'https://sandpine.example.com',
      },
      {
        description: 'an entity inside a link url reads as the human pasted it',
        text: '<https://tide.example.com/?a=1&amp;b=2>',
        seen: 'https://tide.example.com/?a=1&b=2',
      },
      {
        description: 'a mailto reads as the address',
        text: 'mail <mailto:bert@example.com|bert@example.com>',
        seen: 'mail bert@example.com',
      },
      {
        description: 'a member mention reads as @name, or @id with no name',
        text: 'ask <@U0MINA|mina> and <@U0CORAL>',
        seen: 'ask @mina and @U0CORAL',
      },
      {
        description: 'a channel mention reads as #name',
        text: 'post in <#C0REL|releases>',
        seen: 'post in #releases',
      },
      {
        description:
          'a broadcast and a group mention read as the human saw them',
        text: '<!here> and <!subteam^S0SURF|@instructors>',
        seen: '@here and @instructors',
      },
      {
        description: 'a literal angle the human typed stays a literal angle',
        text: 'a &lt;b&gt; tag, then <https://reef.example.com>',
        seen: 'a <b> tag, then https://reef.example.com',
      },
    ];

    TEST_CASES.map((thisCase) =>
      when(`[t0] ${thisCase.description}`, () => {
        then('the seat reads what the human saw', () => {
          expect(asPhoneSlackTextUnescaped({ text: thisCase.text })).toEqual(
            thisCase.seen,
          );
        });
      }),
    );
  });
});
