import type { PhoneLookupKind } from '@src/domain.operations/phone/adapters/PhoneAdapter';
import { genPhoneRefusal } from '@src/domain.operations/phone/render/genPhoneRefusal';

import { assertPhoneFlagGiven } from './assertPhoneFlagGiven';

const USAGE = [
  'rhx phone.contacts get --reach phone://slack=<workspace> --members [--search <words>]',
  'rhx phone.contacts get --reach phone://slack=<workspace> --channels [--search <words>]',
];

/**
 * .what = casts the lookup flags of `phone.contacts` into one lookup, or null when none is asked
 * .why = `--members` and `--channels` turn a `get` into a lookup of an outside app; they are
 *        exclusive, each needs `--reach`, and `--search` needs one of them. a call with none of
 *        them is the contacts read it always was, so `--reach` alone leaves it as is
 */
export const asPhoneLookupArgs = (input: {
  verb: string;
  members: boolean | undefined;
  channels: boolean | undefined;
  search: string | boolean | undefined;
  reach: string | boolean | undefined;
}): { kind: PhoneLookupKind; reach: string; search: string | null } | null => {
  const isMembers = input.members === true;
  const isChannels = input.channels === true;
  const isLookupAsked = isMembers || isChannels || input.search !== undefined;
  if (!isLookupAsked) return null;

  // the lookup is a read: only get carries it
  if (input.verb !== 'get')
    throw genPhoneRefusal({
      vibe: 'bummer, a lookup rides get alone',
      headline: `--members, --channels, and --search belong to phone.contacts get, not ${input.verb}`,
      nodes: [
        ...Array.from(USAGE, (text) => ({ text })),
        { text: 'then add one: rhx phone.contacts set --address <address>' },
      ],
    });
  if (isMembers && isChannels)
    throw genPhoneRefusal({
      vibe: 'bummer, one lookup at a time',
      headline: '--members and --channels are exclusive',
      nodes: [
        { text: 'run one, then the other' },
        ...Array.from(USAGE, (text) => ({ text })),
      ],
    });
  if (!isMembers && !isChannels)
    throw genPhoneRefusal({
      vibe: 'bummer, a search needs a list to search',
      headline: '--search needs --members or --channels',
      nodes: Array.from(USAGE, (text) => ({ text })),
    });

  const flagOfKind = isMembers ? 'members' : 'channels';
  const reach = assertPhoneFlagGiven({
    skill: 'phone.contacts',
    verb: 'get',
    flag: 'reach',
    raw: input.reach,
    takes: 'an app and its root, phone://slack=<workspace>',
    usage: `get --reach phone://slack=<workspace> --${flagOfKind}`,
  });
  const search =
    input.search === undefined
      ? null
      : assertPhoneFlagGiven({
          skill: 'phone.contacts',
          verb: 'get',
          flag: 'search',
          raw: input.search,
          takes: 'one or more words',
          usage: `get --reach ${reach} --${flagOfKind} --search <words>`,
        }).trim();
  return { kind: isMembers ? 'members' : 'channels', reach, search };
};
