import { MalfunctionError } from 'helpful-errors';

import type { SdkSlack } from '@src/access/sdks/sdkSlack';

/**
 * .what = the lookup methods of a slack sdk fake, each of which fails loud if called
 * .why = a suite that reads no roster spreads these in, so a stray call to the member list or the
 *        channel list fails that suite instead of a real slack
 */
export const genSdkSlackLookupUnused = (): Pick<
  SdkSlack,
  'usersList' | 'conversationsList'
> => ({
  usersList: async () => {
    throw new MalfunctionError('sdkSlack.usersList was called, unused');
  },
  conversationsList: async () => {
    throw new MalfunctionError('sdkSlack.conversationsList was called, unused');
  },
});
