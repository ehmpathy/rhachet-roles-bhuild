import type { SdkSlackUser } from '@src/access/sdks/sdkSlack';

import type { PhoneLookupEntry } from '../PhoneAdapter';
import { asPhoneSlackLookupEntryOfUser } from './asPhoneSlackLookupEntryOfUser';
import { isPhoneSlackUserTextable } from './isPhoneSlackUserTextable';

/**
 * .what = the lookup lines of the members a seat may text; a deactivated member and a bot drop out
 * .why = the member list offers only people a seat can reach, each cast onto one lookup line
 */
export const asPhoneSlackLookupEntriesOfUsers = (input: {
  workspace: string;
  users: SdkSlackUser[];
}): PhoneLookupEntry[] =>
  input.users
    .filter((user) => isPhoneSlackUserTextable({ user }))
    .map((user) =>
      asPhoneSlackLookupEntryOfUser({ workspace: input.workspace, user }),
    );
