import { given, then, when } from 'test-fns';

import { asCallNote } from './getShipVerdict';

describe('asCallNote', () => {
  given('[case1] a one-way call', () => {
    when('[t0] it is noted', () => {
      then('it reads as one-way', () => {
        expect(
          asCallNote({ head: { revoke: 'one-way', confidence: '90%' } }),
        ).toEqual('one-way');
      });
    });
  });

  given('[case2] a two-way call with a confidence', () => {
    when('[t0] it is noted', () => {
      then('it reads as how sure', () => {
        expect(
          asCallNote({ head: { revoke: 'two-way', confidence: '70%' } }),
        ).toEqual('70%');
      });
    });
  });

  given('[case3] a call with neither', () => {
    when('[t0] it is noted', () => {
      then('it reads as no note', () => {
        expect(asCallNote({ head: { revoke: 'two-way' } })).toEqual(null);
      });
    });
  });
});
