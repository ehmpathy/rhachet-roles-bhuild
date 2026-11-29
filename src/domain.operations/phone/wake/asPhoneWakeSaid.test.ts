import { given, then, when } from 'test-fns';

import { asPhoneWakeSaid } from './asPhoneWakeSaid';

describe('asPhoneWakeSaid', () => {
  given('[case1] a post by a named author', () => {
    const said = asPhoneWakeSaid({
      post: { slug: 'swell-alert', author: 'the surf desk' },
    });

    when('[t0] the wake line is rendered', () => {
      then('it names the post and its author', () => {
        expect(said).toContain('swell-alert (by the surf desk)');
      });
      then(
        'it names the read that works whatever the hooks subscribe to',
        () => {
          expect(said).toContain('`rhx bulletin get` (absent there = retired)');
        },
      );
      then('it is one line', () => {
        expect(said).not.toContain('\n');
      });
      then('it matches its snapshot', () => {
        expect(said).toMatchSnapshot();
      });
    });
  });
});
