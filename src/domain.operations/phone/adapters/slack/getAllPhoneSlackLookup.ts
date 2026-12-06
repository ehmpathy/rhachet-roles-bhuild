import type {
  SdkSlack,
  SdkSlackChannel,
  SdkSlackOutcome,
  SdkSlackUser,
} from '@src/access/sdks/sdkSlack';
import { asPhoneAuthGenCommand } from '@src/domain.operations/phone/auth/asPhoneAuthGenCommand';
import { genPhoneAuthKey } from '@src/domain.operations/phone/auth/genPhoneAuthKey';
import { genPhoneRefusal } from '@src/domain.operations/phone/render/genPhoneRefusal';

import type {
  PhoneAdapterContext,
  PhoneLookupEntry,
  PhoneLookupKind,
  PhoneLookupResult,
} from '../PhoneAdapter';
import { asPhoneSlackLookupEntriesOfUsers } from './asPhoneSlackLookupEntriesOfUsers';
import { asPhoneSlackLookupEntryOfChannel } from './asPhoneSlackLookupEntryOfChannel';
import { asPhoneSlackWorkspaceOfReach } from './asPhoneSlackWorkspaceOfReach';
import { genPhoneSlackLookupError } from './genPhoneSlackLookupError';
import { getAllPhoneSlackLookupHits } from './getAllPhoneSlackLookupHits';
import { getAllPhoneSlackLookupPages } from './getAllPhoneSlackLookupPages';
import { PHONE_SLACK_KEYS } from './PHONE_SLACK_KEYS';

/**
 * .what = an answer of slack that is no page: the refusal or fault a lookup casts to its fix
 */
type SdkSlackFail = Exclude<SdkSlackOutcome<unknown>, { kind: 'OK' }>;

/**
 * .what = the two sdk calls a lookup makes, so a fake of them stays small
 */
type SdkSlackOfLookup = Pick<SdkSlack, 'usersList' | 'conversationsList'>;

/**
 * .what = the members or the public channels of one slack workspace, narrowed by a search
 * .why = one who adds a contact needs to see whom and what is there; the lookup reads the roster
 *        with the bot token of the workspace, so the names come from slack and are never guessed
 *
 * .note = a member list drops the deactivated and every bot (`is_bot`, and slackbot); a channel
 *         list drops the archived, in the call itself. a search that finds none is an empty
 *         `found`, never a throw
 * .note = the token comes from the keyrack and rides only in the sdk's auth header; the names
 *         return to the caller and go nowhere else
 */
export const getAllPhoneSlackLookup = async (
  input: { reach: string; kind: PhoneLookupKind; search: string | null },
  context: Pick<PhoneAdapterContext, 'keyrackGet' | 'shx' | 'log'> & {
    sdk: SdkSlackOfLookup;
  },
): Promise<PhoneLookupResult> => {
  const workspace = asPhoneSlackWorkspaceOfReach({ reach: input.reach });
  const token = await genPhoneAuthKey(
    { key: PHONE_SLACK_KEYS.token, reach: input.reach },
    context,
  );
  if (!token)
    throw genPhoneRefusal({
      vibe: 'bummer, the phone has no slack token yet',
      headline: `no slack token for ${input.reach}`,
      nodes: [
        {
          text: `a human runs: ${asPhoneAuthGenCommand({ reach: input.reach, vault: null })}`,
        },
      ],
    });

  // every entry of the kind, then the search
  const entries = await getAllEntries(
    { kind: input.kind, workspace, reach: input.reach, token: token.secret },
    context,
  );
  const found = getAllPhoneSlackLookupHits({ entries, search: input.search });
  return { kind: input.kind, total: entries.length, found };
};

/**
 * .what = every entry of one kind, across all pages, with the ones no seat texts dropped
 * .why = a deactivated member and a bot are no one a seat texts; a refusal of slack on any page
 *        ends the walk as the error that names its fix
 */
const getAllEntries = async (
  input: {
    kind: PhoneLookupKind;
    workspace: string;
    reach: string;
    token: string;
  },
  context: { sdk: SdkSlackOfLookup },
): Promise<PhoneLookupEntry[]> => {
  const { token, workspace } = input;
  const asError = (
    outcome: Parameters<typeof genPhoneSlackLookupError>[0]['outcome'],
  ) =>
    genPhoneSlackLookupError({
      outcome,
      kind: input.kind,
      reach: input.reach,
      workspace,
    });

  if (input.kind === 'members') {
    const walked = await getAllPhoneSlackLookupPages<
      SdkSlackUser,
      SdkSlackFail
    >({
      getPage: async ({ cursor }) => {
        const answer = await context.sdk.usersList({ token, cursor });
        if (answer.kind !== 'OK') return { fail: answer };
        return {
          page: { items: answer.users, nextCursor: answer.nextCursor },
        };
      },
    });
    if ('fail' in walked) throw asError(walked.fail);
    return asPhoneSlackLookupEntriesOfUsers({ workspace, users: walked.items });
  }

  const walked = await getAllPhoneSlackLookupPages<
    SdkSlackChannel,
    SdkSlackFail
  >({
    getPage: async ({ cursor }) => {
      const answer = await context.sdk.conversationsList({ token, cursor });
      if (answer.kind !== 'OK') return { fail: answer };
      return {
        page: { items: answer.channels, nextCursor: answer.nextCursor },
      };
    },
  });
  if ('fail' in walked) throw asError(walked.fail);
  return Array.from(walked.items, (channel) =>
    asPhoneSlackLookupEntryOfChannel({ workspace, channel }),
  );
};
