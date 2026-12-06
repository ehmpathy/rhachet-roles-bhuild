import { ConstraintError, MalfunctionError } from 'helpful-errors';

import type {
  SdkSlack,
  SdkSlackHistoryMessage,
  SdkSlackSocket,
} from '@src/access/sdks/sdkSlack';
import type { PhoneInboundText } from '@src/domain.objects/phone/PhoneInboundText';

import { asPhoneAuthGenCommand } from '../../auth/asPhoneAuthGenCommand';
import { genPhoneAuthKey } from '../../auth/genPhoneAuthKey';
import type { PhoneAdapterContext } from '../PhoneAdapter';
import { asPhoneInboundTextOfSlackEvent } from './asPhoneInboundTextOfSlackEvent';
import {
  asPhoneSlackFrame,
  type PhoneSlackMessageEvent,
} from './asPhoneSlackFrame';
import { asPhoneSlackNoticeOfLanded } from './asPhoneSlackNoticeOfLanded';
import { asPhoneSlackSeatOfSignOff } from './asPhoneSlackSeatOfSignOff';
import { asPhoneSlackThreadOfReply } from './asPhoneSlackThreadOfReply';
import { asPhoneSlackWorkspaceOfReach } from './asPhoneSlackWorkspaceOfReach';
import { genPhoneSlackAuthError } from './genPhoneSlackAuthError';
import { PHONE_SLACK_KEYS } from './PHONE_SLACK_KEYS';
import { setPhoneSlackNotice } from './setPhoneSlackNotice';

/**
 * how far back in a dm the app's last post is sought; the app's text is rarely buried deep
 */
const HISTORY_LIMIT = 20;

/**
 * .what = listens on one slack reach over socket mode, and hands each human text up one at a time
 * .why = a reply in slack reaches the seat whose text it answers; slack pushes it over a socket the
 *        app opens, so the grove daemon needs no public endpoint. the host rests the receiver by
 *        backoff when it ends or refuses, so a throw here is a rest, never a crash
 *
 * .note = a message envelope is acked once its text has landed; a land that fails leaves it
 *         unacked, so slack sends it again rather than lose a human's reply. every other envelope
 *         is acked at once
 * .note = only a dm line routes: a dm has one member, the one a human granted, while any member who
 *         joins a public channel could write there (F45, [i007]). a channel line is ignored, silent
 * .note = a thread reply names its thread (`thread_ts`). a fresh dm line names none: the dm's
 *         history before the line is read for the app's own last post, and its `ts` is the thread
 *         (F40). either way the thread's first post is read for the seat it signs off as, so a
 *         reply this grove hears for a seat on another grove is relayed there
 *         (define.phone-reply-relay)
 * .note = a dm line that no seat took is answered in its own thread, so the human never waits on
 *         a reply that will not come; a fresh dm line a seat took is answered with that seat's
 *         address, so a line meant for another seat is seen at once; a channel line stays silent
 * .note = `from` is null: slack gives a member id, and the router fills the address (F41)
 * .note = a bot's post and any subtyped event (edit, join, own post) are skipped
 * .note = no token and no message body is logged; a drop names ids alone
 * .note = deliberate mutation: `life` and `settle` track the socket, and `queue.tail` chains the
 *         hand-ups so one text lands at a time, since the socket's callbacks cannot return into
 *         the caller
 */
export const genPhoneSlackReceiver = async (
  input: {
    reach: string;
    onText: (input: {
      text: PhoneInboundText;
    }) => Promise<{ seat: string | null }>;
  },
  context: PhoneAdapterContext & { sdk: SdkSlack },
): Promise<{ stop: () => Promise<void>; done: Promise<void> }> => {
  const { reach } = input;
  const workspace = asPhoneSlackWorkspaceOfReach({ reach });
  const genCommand = asPhoneAuthGenCommand({ reach, vault: null });

  // both tokens are read before any socket opens; an absent one rests the receiver with the fix
  const appToken = await genPhoneAuthKey(
    { key: PHONE_SLACK_KEYS.app, reach },
    context,
  );
  if (!appToken)
    throw new ConstraintError(`no slack app token for ${reach}`, {
      reason: 'the receiver needs it for socket mode; sends are unharmed',
      hint: `a human runs: ${genCommand}`,
    });
  const botToken = await genPhoneAuthKey(
    { key: PHONE_SLACK_KEYS.token, reach },
    context,
  );
  if (!botToken)
    throw new ConstraintError(`no slack token for ${reach}`, {
      hint: `a human runs: ${genCommand}`,
    });

  // trade the app token for a socket url
  const opened = await context.sdk.connectionsOpen({ token: appToken.secret });
  if (opened.kind !== 'OK')
    throw genPhoneSlackAuthError({
      outcome: opened,
      reach,
      workspace,
      key: PHONE_SLACK_KEYS.app,
    });

  // the socket slot exists before `end`, so a callback the sdk fires inside `openSocket` finds it
  const life: { isEnded: boolean; socket: SdkSlackSocket | null } = {
    isEnded: false,
    socket: null,
  };
  const settle = {
    ok: () => {},
    fail: (_error: unknown) => {},
  };
  const done = new Promise<void>((ok, fail) => {
    settle.ok = ok;
    settle.fail = fail;
  });
  // the texts are handed up one at a time: each waits for the one before it
  const queue = { tail: Promise.resolve() };

  // ends the receiver once, closes the socket, and settles `done` after the queued texts
  const end = (endInput: { error: unknown }): void => {
    if (life.isEnded) return;
    life.isEnded = true;
    life.socket?.close();
    void queue.tail.then(() =>
      endInput.error ? settle.fail(endInput.error) : settle.ok(),
    );
  };

  const handleEvent = async (event: PhoneSlackMessageEvent): Promise<void> => {
    if (event.isSkippable || !event.user) return;
    const thread = await getOneThread(
      { event },
      { reach, token: botToken.secret, context },
    );
    const landed = thread
      ? await input.onText({
          text: asPhoneInboundTextOfSlackEvent({
            event: { ...event, user: event.user },
            reach,
            thread,
          }),
        })
      : { seat: null };

    // the human hears the line's fate where they wrote it, when it earns a word
    const text = asPhoneSlackNoticeOfLanded({ event, landed });
    if (!text) return;
    await setPhoneSlackNotice(
      { reach, channel: event.channel, exid: event.ts, text },
      { sdk: context.sdk, token: botToken.secret, log: context.log },
    );
  };

  life.socket = context.sdk.openSocket({
    url: opened.url,
    onFrame: (raw) => {
      const frame = asPhoneSlackFrame({ raw });
      if (!frame || life.isEnded) return;
      const ack = () => {
        if (frame.envelopeId)
          life.socket?.send(JSON.stringify({ envelope_id: frame.envelopeId }));
      };

      // a disconnect: close, and end `done`, so the host starts the receiver again
      if (frame.type === 'disconnect') {
        ack();
        return end({ error: null });
      }

      // a frame with no message to land is acked at once
      if (frame.type !== 'events_api' || !frame.event) return ack();

      // a message is acked only once it has landed: a land that fails leaves it unacked, so slack
      // sends it again, and the router's uuid from the far-end id lands it once
      const { event } = frame;
      queue.tail = queue.tail.then(async () => {
        if (life.isEnded) return;
        await handleEvent(event).then(ack, (error: unknown) => end({ error }));
      });
    },
    onClose: () => end({ error: null }),
  });
  // a callback inside `openSocket` may have ended the receiver before the slot was filled
  if (life.isEnded) life.socket.close();

  context.log?.(`slack receiver open: ${reach}`);
  return {
    stop: async () => {
      end({ error: null });
      await done;
    },
    done,
  };
};

/**
 * .what = the thread a human's text answers, with the seat its first post signs off as; null for
 *         a drop
 * .why = a thread reply names its thread; a fresh dm line answers the app's last post in that dm;
 *        a line in a channel answers none and is ignored. the post's sign-off names the seat in
 *        full, so the grove that hears the line can relay it to the seat's grove
 *        (define.phone-reply-relay)
 * .note = null only where the answer is known: a history read that fails throws, never drops
 */
const getOneThread = async (
  input: { event: PhoneSlackMessageEvent },
  scope: {
    reach: string;
    token: string;
    context: PhoneAdapterContext & { sdk: SdkSlack };
  },
): Promise<{ exid: string; home: PhoneInboundText['home'] } | null> => {
  const { event } = input;

  // a channel line reaches no seat, thread reply or not: any member who joins a public channel
  // can write there, and a seat hears only the human a human granted it [i007]. a dm has one
  // member, the one the grant named
  if (event.channelType !== 'im') return null;

  // a thread reply names the thread it answers; its first post is read for the seat it names
  const threadOfReply = asPhoneSlackThreadOfReply({ event });
  if (threadOfReply) {
    const [root] = await getAllHistory(
      {
        channel: event.channel,
        latest: threadOfReply,
        inclusive: true,
        limit: 1,
      },
      scope,
    );
    const home =
      root?.ts === threadOfReply && root.text
        ? asPhoneSlackSeatOfSignOff({ text: root.text })
        : null;
    return { exid: threadOfReply, home: home ? { ...home } : null };
  }

  // a fresh dm line: the app's own last post in that dm, before this line
  const history = await getAllHistory(
    {
      channel: event.channel,
      latest: event.ts,
      inclusive: false,
      limit: HISTORY_LIMIT,
    },
    scope,
  );
  const post = history.find((one) => one.botId !== null);
  if (!post) {
    scope.context.log?.(
      `inbound dropped: adapter=slack reach=${scope.reach} channel=${event.channel} exid=${event.ts}; no post of the app to answer`,
    );
    return null;
  }
  const home = post.text
    ? asPhoneSlackSeatOfSignOff({ text: post.text })
    : null;
  return { exid: post.ts, home: home ? { ...home } : null };
};

/**
 * .what = the messages of a dm, newest first, or a loud throw
 * .why = a failed read is no answer: it throws, so the envelope stays unacked and slack sends it
 *        again, rather than a reply dropped on a read that blinked
 */
const getAllHistory = async (
  input: { channel: string; latest: string; inclusive: boolean; limit: number },
  scope: {
    reach: string;
    token: string;
    context: PhoneAdapterContext & { sdk: SdkSlack };
  },
): Promise<SdkSlackHistoryMessage[]> => {
  const history = await scope.context.sdk.conversationsHistory({
    token: scope.token,
    ...input,
  });
  if (history.kind === 'NOT_OK')
    throw new ConstraintError('slack refused the dm history read', {
      reach: scope.reach,
      channel: input.channel,
      latest: input.latest,
      error: history.error,
      hint: 'the app needs the im:history scope; reinstall it from its manifest',
    });
  if (history.kind !== 'OK')
    throw new MalfunctionError('the dm history read failed', {
      reach: scope.reach,
      channel: input.channel,
      latest: input.latest,
      kind: history.kind,
    });
  return history.messages;
};
