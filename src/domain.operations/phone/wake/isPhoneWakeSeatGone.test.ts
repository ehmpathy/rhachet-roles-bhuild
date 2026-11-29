import { given, then, when } from 'test-fns';

import { isPhoneWakeSeatGone } from './isPhoneWakeSeatGone';

describe('isPhoneWakeSeatGone', () => {
  given('[case1] a DEAD seat', () => {
    when('[t0] asked whether its pane is gone', () => {
      then('it is gone, so no wake is said', () => {
        expect(isPhoneWakeSeatGone({ seat: { reachState: 'DEAD' } })).toEqual(
          true,
        );
      });
    });
  });

  given('[case2] a LIVE seat', () => {
    when('[t0] asked whether its pane is gone', () => {
      then('it is not gone', () => {
        expect(isPhoneWakeSeatGone({ seat: { reachState: 'LIVE' } })).toEqual(
          false,
        );
      });
    });
  });

  given('[case3] a DEAF seat', () => {
    when('[t0] asked whether its pane is gone', () => {
      then('it is not gone, so the wake waits for its socket', () => {
        expect(isPhoneWakeSeatGone({ seat: { reachState: 'DEAF' } })).toEqual(
          false,
        );
      });
    });
  });
});
