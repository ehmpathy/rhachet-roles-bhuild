import type { SdkSlackChannel } from '@src/access/sdks/sdkSlack';

import type { PhoneLookupEntry } from '../PhoneAdapter';
import { asPhoneSlackAddressString } from './asPhoneSlackAddressString';
import { PHONE_SLACK_LIMITS } from './PHONE_SLACK_LIMITS';
import { PhoneSlackAddress } from './PhoneSlackAddress';

/**
 * .what = casts one slack channel onto a lookup line
 * .why = the line names the channel, its topic (or its purpose), the id the contact needs, and
 *        whether the app is in it: a channel the app is not in needs an invite before a send
 */
export const asPhoneSlackLookupEntryOfChannel = (input: {
  workspace: string;
  channel: SdkSlackChannel;
}): PhoneLookupEntry => {
  const { channel } = input;
  const title = [channel.topic, channel.purpose].find((text) => text !== '');
  return {
    name: channel.name,
    title: title ?? null,
    id: channel.id,
    facts: [
      ...(channel.numMembers === null ? [] : [`${channel.numMembers} members`]),
      channel.isMember
        ? 'app is in it'
        : 'app is not in it: invite it before a send',
    ],
    isInviteOwed: !channel.isMember,
    address: PHONE_SLACK_LIMITS.namePattern.test(channel.name)
      ? asPhoneSlackAddressString({
          address: new PhoneSlackAddress({
            workspace: input.workspace,
            kind: 'channel',
            name: channel.name,
          }),
        })
      : null,
  };
};
