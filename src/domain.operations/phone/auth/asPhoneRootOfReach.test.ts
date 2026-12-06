import { given, then, when } from 'test-fns';

import { asPhoneAuthReachOfRoot } from './asPhoneAuthReachOfRoot';
import { asPhoneRootOfReach } from './asPhoneRootOfReach';

describe('asPhoneRootOfReach', () => {
  given('[case1] a root reach', () => {
    when('[t0] the reach is cast to its root', () => {
      then('it casts to its adapter and root, with no rest', () => {
        expect(asPhoneRootOfReach({ reach: 'phone://slack=sandpine' })).toEqual(
          {
            adapter: 'slack',
            root: 'sandpine',
            rest: '',
          },
        );
      });
      then('it round trips with the builder', () => {
        const reach = asPhoneAuthReachOfRoot({
          adapter: 'slack',
          root: 'tidepool',
        });
        expect(asPhoneRootOfReach({ reach })).toMatchObject({
          adapter: 'slack',
          root: 'tidepool',
        });
      });
    });
  });

  given('[case2] a contact address', () => {
    when('[t0] the address is cast to its root', () => {
      then('it casts to its root, with the tail in rest', () => {
        expect(
          asPhoneRootOfReach({ reach: 'phone://slack=sandpine/member=bert' }),
        ).toEqual({ adapter: 'slack', root: 'sandpine', rest: '/member=bert' });
      });
    });
  });

  given('[case3] a string that is no reach', () => {
    const raws = [
      '',
      'slack=sandpine',
      'phone://slack',
      'phone://Slack=x',
      'phone://slack=Sand_pine',
    ];
    when('[t0] the string is cast to a root', () => {
      raws.forEach((reach) =>
        then(`${JSON.stringify(reach)} casts to null`, () => {
          expect(asPhoneRootOfReach({ reach })).toEqual(null);
        }),
      );
    });
  });
});
