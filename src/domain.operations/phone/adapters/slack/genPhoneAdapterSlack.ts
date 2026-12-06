import { ConstraintError } from 'helpful-errors';

import type { SdkSlack } from '@src/access/sdks/sdkSlack';
import { asPhoneAuthGenCommand } from '@src/domain.operations/phone/auth/asPhoneAuthGenCommand';

import { asPhoneAuthReachOfRoot } from '../../auth/asPhoneAuthReachOfRoot';
import { genPhoneAuthKey } from '../../auth/genPhoneAuthKey';
import type { PhoneAdapter } from '../PhoneAdapter';
import { asPhoneAddressOfAdapterFromSlack } from './asPhoneAddressOfAdapterFromSlack';
import { asPhoneSlackAddress } from './asPhoneSlackAddress';
import { asPhoneSlackAddressFromAdapter } from './asPhoneSlackAddressFromAdapter';
import { asPhoneSlackContactAdmission } from './asPhoneSlackContactAdmission';
import { asPhoneSlackManifestUrl } from './asPhoneSlackManifestUrl';
import { asPhoneSlackWarnOfWorkspace } from './asPhoneSlackWarnOfWorkspace';
import { asPhoneSlackWorkspaceOfReach } from './asPhoneSlackWorkspaceOfReach';
import { genPhoneSlackAuthError } from './genPhoneSlackAuthError';
import { genPhoneSlackReceiver } from './genPhoneSlackReceiver';
import { getAllPhoneSlackLookup } from './getAllPhoneSlackLookup';
import { PHONE_SLACK_APP_NAME } from './PHONE_SLACK_APP_NAME';
import { PHONE_SLACK_KEYS } from './PHONE_SLACK_KEYS';
import { setPhoneSlackPost } from './setPhoneSlackPost';

/**
 * .what = the slack entry of the adapter registry
 * .why = slack supplies its parse, its keys, its guided setup, its contact proof (a hello), and
 *        its emitter; the core supplies the gates, the records, and the daemon
 *
 * .note = built with its own sdk at the composition root, so no core file names the slack sdk
 * .note = the receiver listens over socket mode with the app-level token, a second key of the
 *         reach; an org with only the bot token still sends, and its receiver rests (F43)
 */
export const genPhoneAdapterSlack = (input: {
  sdk: SdkSlack;
}): PhoneAdapter => ({
  kind: 'app',
  name: 'slack',

  asAddress: (input) =>
    asPhoneAddressOfAdapterFromSlack({ address: asPhoneSlackAddress(input) }),

  asAddressOfMany: ({ root }) =>
    `${asPhoneAuthReachOfRoot({ adapter: 'slack', root })}/channel=<name>`,

  auth: {
    keys: ({ reach }) => [
      {
        key: PHONE_SLACK_KEYS.token,
        role: 'bearer',
        reach,
        label: 'the bot user oauth token (xoxb-…)',
      },
      {
        key: PHONE_SLACK_KEYS.app,
        role: 'listen',
        reach,
        label: 'the app-level token (xapp-…)',
      },
    ],
    steps: ({ reach }) => [
      {
        text: 'create the slack app from the phone manifest (its scopes, socket mode, and events are set)',
        children: [
          { text: asPhoneSlackManifestUrl({ appName: PHONE_SLACK_APP_NAME }) },
        ],
      },
      { text: 'install it to the workspace' },
      {
        text: 'upload a 💧 as the app icon, under basic information → display information',
        children: [
          {
            text: 'https://github.com/ehmpathy/rhachet-roles-bhuild/raw/main/src/domain.roles/dispatcher/assets/phone.slack.icon.png',
          },
        ],
      },
      {
        text: 'copy the bot user oauth token (xoxb-…) from oauth & permissions',
        children: [
          { text: `it is kept in the keyrack at ${reach}, never in a file` },
        ],
      },
      {
        text: 'generate an app-level token with scope connections:write, under basic information → app-level tokens, then copy it (xapp-…)',
        children: [
          {
            text: `it lets the grove hear replies, and is kept in the keyrack at ${reach}, never in a file`,
          },
          {
            text: 'every grove may read it: slack spreads replies across every socket open on the app, and a grove that hears a reply to a seat on another grove relays it there over the tailnet',
          },
        ],
      },
    ],
    prove: async ({ reach }, context) => {
      const token = await genPhoneAuthKey(
        { key: PHONE_SLACK_KEYS.token, reach },
        context,
      );
      if (!token)
        throw new ConstraintError(`no slack token for ${reach}`, {
          hint: `a human runs: ${asPhoneAuthGenCommand({ reach, vault: null })}`,
        });
      const appToken = await genPhoneAuthKey(
        { key: PHONE_SLACK_KEYS.app, reach },
        context,
      );
      if (!appToken)
        throw new ConstraintError(`no slack app token for ${reach}`, {
          hint: `a human runs: ${asPhoneAuthGenCommand({ reach, vault: null })}`,
        });
      const outcome = await input.sdk.authTest({ token: token.secret });
      const workspace = asPhoneSlackWorkspaceOfReach({ reach });
      if (outcome.kind !== 'OK')
        throw genPhoneSlackAuthError({
          outcome,
          reach,
          workspace,
          key: PHONE_SLACK_KEYS.token,
        });

      // the app token is proven by the one call that needs it: the socket url
      const opened = await input.sdk.connectionsOpen({
        token: appToken.secret,
      });
      if (opened.kind !== 'OK')
        throw genPhoneSlackAuthError({
          outcome: opened,
          reach,
          workspace,
          key: PHONE_SLACK_KEYS.app,
        });
      return {
        proof: `workspace ${outcome.team} (${outcome.url}); the app token opens a socket`,
        warn: asPhoneSlackWarnOfWorkspace({
          workspace,
          team: outcome.team,
          url: outcome.url,
        }),
      };
    },
  },

  contact: {
    admits: asPhoneSlackContactAdmission,
    // a member is heard in the dm the seat began; a channel is for posts only
    hears: ({ address }) =>
      asPhoneSlackAddressFromAdapter({ address }).kind === 'member',
    keys: ({ address }) => {
      const slack = asPhoneSlackAddressFromAdapter({ address });
      return [
        {
          key:
            slack.kind === 'member'
              ? PHONE_SLACK_KEYS.member
              : PHONE_SLACK_KEYS.channel,
          role: 'target',
          reach: address.canonical,
          label:
            slack.kind === 'member'
              ? `the slack member id of ${slack.name} (U…)`
              : `the slack channel id of #${slack.name} (C…)`,
        },
      ];
    },
    steps: ({ address }) => {
      const slack = asPhoneSlackAddressFromAdapter({ address });
      if (slack.kind === 'member')
        return [
          {
            text: `in slack, open ${slack.name}'s profile, click ⋮, then copy member id (U…)`,
          },
        ];
      return [
        {
          text: `in slack, invite the app to #${slack.name}: /invite @${PHONE_SLACK_APP_NAME}`,
        },
        {
          text: `open #${slack.name}, click its name, and copy the channel id (C…) at the bottom`,
        },
        {
          text: 'a channel is for posts: a seat posts there, but no reply in a channel reaches a seat, since anyone who joins could write it. a seat hears a member only in a dm it began',
        },
      ];
    },
    prove: async ({ address, self, credentials }) => {
      const slack = asPhoneSlackAddressFromAdapter({ address });
      const hello =
        slack.kind === 'member'
          ? `the seat can text you here now, ${slack.name}. to answer it, reply in the thread of its text.`
          : `the seat can post in #${slack.name} now. a reply here does not reach the seat; a seat hears a member only in a dm it began.`;
      return setPhoneSlackPost(
        {
          address: slack,
          what: `🦫 ${hello}`,
          self,
          threadExid: null,
          credentials,
        },
        { sdk: input.sdk },
      );
    },
  },

  emit: async ({ record, address, self, credentials }) =>
    setPhoneSlackPost(
      {
        address: asPhoneSlackAddressFromAdapter({ address }),
        what: record.what,
        self,
        threadExid: null,
        credentials,
      },
      { sdk: input.sdk },
    ),

  reply: async ({ record, address, target, self, credentials }) =>
    setPhoneSlackPost(
      {
        address: asPhoneSlackAddressFromAdapter({ address }),
        what: record.what,
        self,
        threadExid: target.exid,
        credentials,
      },
      { sdk: input.sdk },
    ),

  receive: async ({ reach, onText }, context) =>
    genPhoneSlackReceiver({ reach, onText }, { ...context, sdk: input.sdk }),

  label: ({ address }) => {
    const slack = asPhoneSlackAddressFromAdapter({ address });
    return slack.kind === 'member'
      ? `slack dm to ${slack.name}`
      : `slack post in #${slack.name}`;
  },

  lookup: async (args, context) =>
    getAllPhoneSlackLookup(args, { ...context, sdk: input.sdk }),
});
