import { given, then, when } from 'test-fns';

import { asPhoneAuthReachOfRoot } from './asPhoneAuthReachOfRoot';

describe('asPhoneAuthReachOfRoot', () => {
  given('[case1] an adapter and a root', () => {
    const cases = [
      { adapter: 'slack', root: 'sandpine', reach: 'phone://slack=sandpine' },
      { adapter: 'slack', root: 'tidepool', reach: 'phone://slack=tidepool' },
    ];
    when('[t0] the reach is cast from its adapter and root', () => {
      cases.forEach((one) =>
        then(`${one.adapter} + ${one.root} casts to ${one.reach}`, () => {
          expect(asPhoneAuthReachOfRoot(one)).toEqual(one.reach);
        }),
      );
    });
  });
});
