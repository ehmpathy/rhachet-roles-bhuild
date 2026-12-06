import { ConstraintError } from 'helpful-errors';
import { keyrack } from 'rhachet/keyrack';
import { given, then, useBeforeAll, useThen, when } from 'test-fns';

import { PhoneAddressOfAdapter } from '@src/domain.objects/phone/PhoneAddressOfAdapter';
import { asPhoneSlackAddressFromAdapter } from '@src/domain.operations/phone/adapters/slack/asPhoneSlackAddressFromAdapter';
import { asPhoneSlackAddressString } from '@src/domain.operations/phone/adapters/slack/asPhoneSlackAddressString';
import { getAllPhoneSlackLookupPages } from '@src/domain.operations/phone/adapters/slack/getAllPhoneSlackLookupPages';
import { PHONE_SLACK_KEYS } from '@src/domain.operations/phone/adapters/slack/PHONE_SLACK_KEYS';
import { PHONE_SLACK_LIMITS } from '@src/domain.operations/phone/adapters/slack/PHONE_SLACK_LIMITS';
import { genPhoneAuthKey } from '@src/domain.operations/phone/auth/genPhoneAuthKey';
import { shx } from '@src/infra/shell/shx';

import { genSdkSlack } from './sdkSlack';

/**
 * .what = the slack web api itself, called for real: auth.test, a dm to the live contact, a reply
 *         in that dm's thread, a post to the live channel, the two lookups, the dm history read,
 *         and socket mode (apps.connections.open, then a real socket that hears slack's hello)
 * .why = the loopback suite proves each fault path; only a real call proves slack takes the
 *        `Authorization: Bearer` header, the bot token, the member id and the channel id that
 *        phone.auth and phone.contacts wrote, and a `thread_ts` that threads
 *
 * .note = the contact and the channel are each a keyrack key (env test), never a tracked value:
 *         their workspace and names are the human's to name. each key this test reads is the one
 *         the send reads
 * .note = each run posts to the live contact and the live channel; those posts are the proof a
 *         human can read
 * .note = this file fails loud, with the command, until a human has written each key; it is never
 *         skipped
 */
const CONTACT_KEY = 'PHONE_SLACK_LIVE_CONTACT';
const CHANNEL_KEY = 'PHONE_SLACK_LIVE_CHANNEL';

const getLiveAddress = (input: { envKey: string; hint: string }) => {
  const raw = process.env[input.envKey];
  if (!raw)
    throw new ConstraintError(
      `${input.envKey} is required for the live slack test`,
      { hint: input.hint },
    );
  const root = raw.slice('phone://slack='.length).split('/')[0] ?? '';
  return asPhoneSlackAddressFromAdapter({
    address: new PhoneAddressOfAdapter({
      adapter: 'slack',
      root,
      canonical: raw,
    }),
  });
};

const getLiveContact = () =>
  getLiveAddress({
    envKey: CONTACT_KEY,
    hint: `a human runs, from his own terminal in a seat's tree: rhx phone.auth gen --reach phone://slack=<workspace> --vault <vault>; rhx phone.contacts set --address phone://slack=<workspace>/member=<name> --for @:<clone>; rhx keyrack set --owner ehmpath --env test --key ${CONTACT_KEY} (value: that member address)`,
  });

const getLiveChannel = () =>
  getLiveAddress({
    envKey: CHANNEL_KEY,
    hint: `a human runs, from his own terminal in a seat's tree: rhx phone.contacts set --address phone://slack=<workspace>/channel=<name> --for @:<clone>; rhx keyrack set --owner ehmpath --env test --key ${CHANNEL_KEY} (value: that channel address)`,
  });

const getLiveKey = async (input: {
  key: string;
  reach: string;
  hint: string;
}) => {
  const found = await genPhoneAuthKey(
    { key: input.key, reach: input.reach },
    {
      keyrackGet: keyrack.get.bind(keyrack),
      shx: (command) => shx(command),
    },
  );
  if (!found)
    throw new ConstraintError(`${input.key} is absent at ${input.reach}`, {
      hint: input.hint,
    });
  return found.secret;
};

const getLiveToken = (input: { workspace: string }) =>
  getLiveKey({
    key: PHONE_SLACK_KEYS.token,
    reach: `phone://slack=${input.workspace}`,
    hint: `a human runs: rhx phone.auth gen --reach phone://slack=${input.workspace} --vault <vault>`,
  });

const getLiveAppToken = (input: { workspace: string }) =>
  getLiveKey({
    key: PHONE_SLACK_KEYS.app,
    reach: `phone://slack=${input.workspace}`,
    hint: `a human runs, from his own terminal in a seat's tree: rhx phone.auth gen --reach phone://slack=${input.workspace} --vault <vault> (it asks for the app-level token, scope connections:write)`,
  });

// the socket answers its first frame (slack's hello) or closes; a bound wait, so a dead socket fails
const getFirstFrameOfSocket = (input: {
  sdk: ReturnType<typeof genLiveSdk>;
  url: string;
}): Promise<{ frame: string | null }> =>
  new Promise((done) => {
    const timer = setTimeout(() => {
      socket.close();
      done({ frame: null });
    }, 15_000);
    const socket = input.sdk.openSocket({
      url: input.url,
      onFrame: (frame) => {
        clearTimeout(timer);
        socket.close();
        done({ frame });
      },
      onClose: () => {
        clearTimeout(timer);
        done({ frame: null });
      },
    });
  });

// a live answer carries ids, urls, and ts that change per run; each string but the kind is masked,
// so the snapshot pins the shape slack answers with, never the values of one run
const asLiveSnapshot = (input: { value: unknown }): unknown =>
  JSON.parse(JSON.stringify(input.value), (key, value) =>
    typeof value === 'string' && key !== 'kind' ? `<${key}>` : value,
  );

const genLiveSdk = () =>
  genSdkSlack({ apiUrl: null, timeoutMs: PHONE_SLACK_LIMITS.callTimeoutMs });

describe('sdkSlack, against the live workspace', () => {
  given('[case1] the live contact, with the keys phone.auth wrote', () => {
    const live = useBeforeAll(async () => {
      const address = getLiveContact();
      const token = await getLiveToken({ workspace: address.workspace });
      const reach = asPhoneSlackAddressString({ address });
      const member = await getLiveKey({
        key: PHONE_SLACK_KEYS.member,
        reach,
        hint: `a human runs, from his own terminal in a seat's tree: rhx phone.contacts set --address ${reach} --for @:<clone>`,
      });
      return { address, token, member, sdk: genLiveSdk() };
    });

    when('[t0] auth.test is called with the bot token', () => {
      const result = useThen('slack answers', () =>
        live.sdk.authTest({ token: live.token }),
      );

      then('slack takes the bearer header and the token', () => {
        expect(result.kind).toEqual('OK');
      });

      then('the token is of the contact workspace', () => {
        if (result.kind !== 'OK') throw new Error(`auth.test: ${result.kind}`);
        expect(result.url).toContain(`${live.address.workspace}.slack.com`);
      });

      then('the masked answer matches the snapshot', () => {
        expect(asLiveSnapshot({ value: result })).toMatchSnapshot();
      });
    });

    when('[t1] one dm is posted to the live member', () => {
      const result = useThen('slack answers', () =>
        live.sdk.postMessage({
          token: live.token,
          channel: live.member,
          text: 'the bhuild phone live test: this dm proves a seat reaches you on slack',
          threadTs: null,
        }),
      );

      then('slack takes the post and names its ts', () => {
        expect(result.kind).toEqual('OK');
        if (result.kind !== 'OK')
          throw new Error(`postMessage: ${result.kind}`);
        expect(result.ts).toMatch(/^\d+\.\d+$/);
      });
    });

    when('[t2] a dm is posted, then a reply in its thread', () => {
      const result = useThen('slack answers each', async () => {
        const first = await live.sdk.postMessage({
          token: live.token,
          channel: live.member,
          text: 'the bhuild phone live test: this dm starts a thread',
          threadTs: null,
        });
        if (first.kind !== 'OK') throw new Error(`postMessage: ${first.kind}`);
        // the same shape a send builds for a reply: the first post's ts rides as thread_ts
        const reply = await live.sdk.postMessage({
          token: live.token,
          channel: live.member,
          text: 'the bhuild phone live test: this reply sits in that thread',
          threadTs: first.ts,
        });
        return { first, reply };
      });

      then('slack takes the reply, and names the thread it sits in', () => {
        expect(result.reply.kind).toEqual('OK');
        if (result.reply.kind !== 'OK')
          throw new Error(`postMessage: ${result.reply.kind}`);
        expect(result.reply.ts).toMatch(/^\d+\.\d+$/);
        expect(result.reply.threadTs).toEqual(result.first.ts);
      });

      then('the masked answers match the snapshot', () => {
        expect(asLiveSnapshot({ value: result })).toMatchSnapshot();
      });
    });

    when('[t6] the dm history is read before a later post', () => {
      const result = useThen('slack answers each', async () => {
        const first = await live.sdk.postMessage({
          token: live.token,
          channel: live.member,
          text: 'the bhuild phone live test: this dm is the app post a fresh line answers\n— phone://grove=bert-laptop/tree=svc-lessons/clone=mechanic',
          threadTs: null,
        });
        if (first.kind !== 'OK') throw new Error(`postMessage: ${first.kind}`);
        const later = await live.sdk.postMessage({
          token: live.token,
          channel: live.member,
          text: 'the bhuild phone live test: this dm stands in for the fresh line',
          threadTs: null,
        });
        if (later.kind !== 'OK') throw new Error(`postMessage: ${later.kind}`);
        if (!first.channel) throw new Error('postMessage named no dm channel');
        // the same call the receiver makes for a fresh dm line: the dm id, before that line
        const history = await live.sdk.conversationsHistory({
          token: live.token,
          channel: first.channel,
          latest: later.ts,
          inclusive: false,
          limit: 20,
        });
        // the same call the receiver makes for a thread reply: the thread's first post, by its ts
        const root = await live.sdk.conversationsHistory({
          token: live.token,
          channel: first.channel,
          latest: first.ts,
          inclusive: true,
          limit: 1,
        });
        return { first, history, root };
      });

      then('the inclusive read names the first post, with its sign-off', () => {
        if (result.root.kind !== 'OK')
          throw new Error(`conversationsHistory: ${result.root.kind}`);
        if (result.first.kind !== 'OK') throw new Error('first post');
        const [root] = result.root.messages;
        expect(root?.ts).toEqual(result.first.ts);
        // slack may wrap a link-shaped value in angle brackets; the parser reads either form
        expect(root?.text).toMatch(
          /— <?phone:\/\/grove=bert-laptop\/tree=svc-lessons\/clone=mechanic>?$/,
        );
      });

      then('slack names the dm id, a `D…` id', () => {
        expect(result.first.kind === 'OK' && result.first.channel).toMatch(
          /^D[A-Z0-9]+$/,
        );
      });

      then('slack takes the read (im:history is granted)', () => {
        expect(result.history.kind).toEqual('OK');
      });

      then('the read names the app post, as a bot post', () => {
        if (result.history.kind !== 'OK')
          throw new Error(`conversationsHistory: ${result.history.kind}`);
        if (result.first.kind !== 'OK') throw new Error('first post');
        const firstTs = result.first.ts;
        const found = result.history.messages.find((one) => one.ts === firstTs);
        expect(found?.botId).toBeTruthy();
      });
    });

    when('[t7] the app token opens socket mode', () => {
      const result = useThen(
        'slack answers, and the socket speaks',
        async () => {
          const appToken = await getLiveAppToken({
            workspace: live.address.workspace,
          });
          const opened = await live.sdk.connectionsOpen({ token: appToken });
          if (opened.kind !== 'OK') return { opened, first: null };
          const first = await getFirstFrameOfSocket({
            sdk: live.sdk,
            url: opened.url,
          });
          return { opened, first };
        },
      );

      then('slack takes the app token, and names a wss url', () => {
        expect(result.opened.kind).toEqual('OK');
        if (result.opened.kind !== 'OK')
          throw new Error(`connectionsOpen: ${result.opened.kind}`);
        expect(result.opened.url).toMatch(/^wss:\/\//);
      });

      then('the real socket opens and slack says hello first', () => {
        expect(result.first?.frame).toBeTruthy();
        const frame = JSON.parse(result.first?.frame ?? '{}');
        expect(frame.type).toEqual('hello');
      });

      then('the masked open answer matches the snapshot', () => {
        expect(asLiveSnapshot({ value: result.opened })).toMatchSnapshot();
      });
    });

    when('[t4] the members of the workspace are listed', () => {
      const result = useThen('slack answers every page', () =>
        getAllPhoneSlackLookupPages({
          getPage: async ({ cursor }) => {
            const answer = await live.sdk.usersList({
              token: live.token,
              cursor,
            });
            if (answer.kind !== 'OK') return { fail: answer.kind };
            return {
              page: { items: answer.users, nextCursor: answer.nextCursor },
            };
          },
        }),
      );

      then('slack takes the read (users:read is granted)', () => {
        expect(result).not.toHaveProperty('fail');
      });

      then('the list names the member id phone.contacts wrote', () => {
        if ('fail' in result) throw new Error(`usersList: ${result.fail}`);
        expect(Array.from(result.items, (one) => one.id)).toContain(
          live.member,
        );
      });
    });
  });

  given('[case2] the live channel, with the id phone.contacts wrote', () => {
    const live = useBeforeAll(async () => {
      const address = getLiveChannel();
      const token = await getLiveToken({ workspace: address.workspace });
      const reach = asPhoneSlackAddressString({ address });
      const channel = await getLiveKey({
        key: PHONE_SLACK_KEYS.channel,
        reach,
        hint: `a human runs, from his own terminal in a seat's tree: rhx phone.contacts set --address ${reach} --for @:<clone>`,
      });
      return { address, token, channel, sdk: genLiveSdk() };
    });

    when('[t3] one post is made to the live channel', () => {
      const result = useThen('slack answers', () =>
        live.sdk.postMessage({
          token: live.token,
          channel: live.channel,
          text: 'the bhuild phone live test: this post proves a seat reaches the channel on slack',
          threadTs: null,
        }),
      );

      then('slack takes the post and names its ts', () => {
        expect(result.kind).toEqual('OK');
        if (result.kind !== 'OK')
          throw new Error(`postMessage: ${result.kind}`);
        expect(result.ts).toMatch(/^\d+\.\d+$/);
      });
    });

    when('[t5] the channels of the workspace are listed', () => {
      const result = useThen('slack answers every page', () =>
        getAllPhoneSlackLookupPages({
          getPage: async ({ cursor }) => {
            const answer = await live.sdk.conversationsList({
              token: live.token,
              cursor,
            });
            if (answer.kind !== 'OK') return { fail: answer.kind };
            return {
              page: { items: answer.channels, nextCursor: answer.nextCursor },
            };
          },
        }),
      );

      then('slack takes the read (channels:read is granted)', () => {
        expect(result).not.toHaveProperty('fail');
      });

      then('the list names the channel id phone.contacts wrote', () => {
        if ('fail' in result)
          throw new Error(`conversationsList: ${result.fail}`);
        expect(Array.from(result.items, (one) => one.id)).toContain(
          live.channel,
        );
      });
    });
  });
});
