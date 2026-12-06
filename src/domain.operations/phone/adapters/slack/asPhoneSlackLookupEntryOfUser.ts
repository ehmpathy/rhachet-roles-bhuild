import type { SdkSlackUser } from '@src/access/sdks/sdkSlack';

import type { PhoneLookupEntry } from '../PhoneAdapter';
import { asPhoneSlackAddressString } from './asPhoneSlackAddressString';
import { PHONE_SLACK_LIMITS } from './PHONE_SLACK_LIMITS';
import { PhoneSlackAddress } from './PhoneSlackAddress';

/**
 * .what = casts one slack member onto a lookup line
 * .why = the line names the handle the address spells, the real name a human knows, and the id
 *        the contact needs; the display name rides as a fact when it differs, since a search hits it
 *
 * .note = a handle that is no plain address name has a null address, so no set command is offered
 */
export const asPhoneSlackLookupEntryOfUser = (input: {
  workspace: string;
  user: SdkSlackUser;
}): PhoneLookupEntry => {
  const { user } = input;
  const isDisplayNew =
    user.displayName !== '' &&
    user.displayName !== user.realName &&
    user.displayName !== user.name;
  return {
    name: user.name,
    title: user.realName !== '' ? user.realName : null,
    id: user.id,
    facts: isDisplayNew ? [`display name ${user.displayName}`] : [],
    isInviteOwed: false,
    address: PHONE_SLACK_LIMITS.namePattern.test(user.name)
      ? asPhoneSlackAddressString({
          address: new PhoneSlackAddress({
            workspace: input.workspace,
            kind: 'member',
            name: user.name,
          }),
        })
      : null,
  };
};
