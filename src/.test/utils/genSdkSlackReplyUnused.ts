import { MalfunctionError } from 'helpful-errors';

import type { SdkSlack } from '@src/access/sdks/sdkSlack';

/**
 * .what = the reply-leg methods of a slack sdk fake, each of which fails loud if called
 * .why = a suite that has no receiver spreads these in, so a stray call to the socket mode open,
 *        the history read, or the socket fails that suite instead of a real slack
 */
export const genSdkSlackReplyUnused = (): Pick<
  SdkSlack,
  'connectionsOpen' | 'conversationsHistory' | 'openSocket'
> => ({
  connectionsOpen: async () => {
    throw new MalfunctionError('sdkSlack.connectionsOpen was called, unused');
  },
  conversationsHistory: async () => {
    throw new MalfunctionError(
      'sdkSlack.conversationsHistory was called, unused',
    );
  },
  openSocket: () => {
    throw new MalfunctionError('sdkSlack.openSocket was called, unused');
  },
});
