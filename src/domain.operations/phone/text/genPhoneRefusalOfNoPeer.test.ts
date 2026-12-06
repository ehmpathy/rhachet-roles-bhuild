import { given, then, when } from 'test-fns';

import { genPhoneRefusalOfNoPeer } from './genPhoneRefusalOfNoPeer';

describe('genPhoneRefusalOfNoPeer', () => {
  given('[case1] a text that names no one', () => {
    when('[t0] the refusal is generated', () => {
      then('the refusal names the peer form and where to see who', () => {
        const error = genPhoneRefusalOfNoPeer();
        expect(error.message).toContain('a text must name a peer');
        expect(error.message).toContain('rhx phone.contacts get');
      });
    });
  });
});
