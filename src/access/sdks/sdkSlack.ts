import { ConstraintError } from 'helpful-errors';

import { asErrorCode } from '@src/infra/errors/asErrorCode';

/**
 * .what = every answer a slack api call can end in, as one closed union
 * .why = the adapter casts each onto a fate; the sdk never decides a fate, and never throws on a
 *        slack answer, so a caller handles every case it can meet
 *
 * .note = UNREACHABLE = the request never left (dns, refused): safe to send again.
 *         TIMEOUT = it left and no answer came: slack may have it
 */
export type SdkSlackOutcome<TOk> =
  | ({ kind: 'OK' } & TOk)
  | { kind: 'NOT_OK'; error: string }
  | { kind: 'LIMITED'; retryAfterS: number }
  | { kind: 'HTTP'; status: number }
  | { kind: 'UNREACHABLE'; reason: string }
  | { kind: 'TIMEOUT' };

/**
 * .what = one member of a slack workspace, as `users.list` names it
 */
export interface SdkSlackUser {
  id: string;
  name: string;
  realName: string;
  displayName: string;
  isBot: boolean;
  isDeleted: boolean;
}

/**
 * .what = one public channel of a slack workspace, as `conversations.list` names it
 * .note = `numMembers` is null where slack gave no count
 */
export interface SdkSlackChannel {
  id: string;
  name: string;
  topic: string;
  purpose: string;
  numMembers: number | null;
  isMember: boolean;
}

/**
 * .what = the slack web api boundary: auth.test, chat.postMessage, and the two lookups, over fetch
 * .why = a few calls are all the phone needs; a token rides only in the auth header of the call it
 *        is passed to, and never into a return value, an error, or a log
 *
 * .note = a lookup returns one page; `nextCursor` is null on the last, and the caller walks the pages
 */
export interface SdkSlack {
  authTest: (input: {
    token: string;
  }) => Promise<SdkSlackOutcome<{ team: string; url: string }>>;
  postMessage: (input: {
    token: string;
    channel: string;
    text: string;
    threadTs: string | null;
  }) => Promise<
    SdkSlackOutcome<{ ts: string; channel?: string; threadTs?: string }>
  >;
  usersList: (input: {
    token: string;
    cursor: string | null;
  }) => Promise<
    SdkSlackOutcome<{ users: SdkSlackUser[]; nextCursor: string | null }>
  >;
  conversationsList: (input: {
    token: string;
    cursor: string | null;
  }) => Promise<
    SdkSlackOutcome<{ channels: SdkSlackChannel[]; nextCursor: string | null }>
  >;

  /**
   * apps.connections.open: trades the app-level token (`xapp-…`) for a one-use socket url
   */
  connectionsOpen: (input: {
    token: string;
  }) => Promise<SdkSlackOutcome<{ url: string }>>;

  /**
   * conversations.history: the messages of one channel up to `latest`, newest first; `inclusive`
   * keeps the message at `latest` itself, so a read of one message by its ts is one call
   */
  conversationsHistory: (input: {
    token: string;
    channel: string;
    latest: string;
    inclusive: boolean;
    limit: number;
  }) => Promise<SdkSlackOutcome<{ messages: SdkSlackHistoryMessage[] }>>;

  /**
   * opens the socket mode connection at a url that connectionsOpen gave; `onClose` fires when the
   * connection ends for any cause. refuses loud where node has no global WebSocket
   */
  openSocket: (input: {
    url: string;
    onFrame: (frame: string) => void;
    onClose: () => void;
  }) => SdkSlackSocket;
}

/**
 * .what = one message of a conversation's history, cut to the fields the receiver reads
 * .why = the receiver finds the app's own last post by who posted it, and reads the seat address
 *        that post signs off with, so a reply relays to the seat's grove
 * .note = `text` rides only for the app's own posts; a human's words are never kept here
 */
export interface SdkSlackHistoryMessage {
  ts: string;
  user: string | null;
  botId: string | null;
  text: string | null;
}

/**
 * .what = one open socket mode connection: send a frame, or close it
 * .why = the receiver reads and acks frames; it never names the websocket class, so a test hands
 *        it a fake
 */
export interface SdkSlackSocket {
  send: (frame: string) => void;
  close: () => void;
}

const SLACK_LOOKUP_PAGE_LIMIT = 200;

const SLACK_API_URL_DEFAULT = 'https://slack.com/api';

// the mark a body read leaves when the timer cut it short; no json can equal it
const BODY_ABORTED = Symbol('slack.body.aborted');

/**
 * .what = builds the slack sdk against one api base url
 * .why = a test points it at a loopback server, for the fault paths slack will not emit on
 *        demand; any other host than slack.com is refused, so the token can only reach slack
 */
export const genSdkSlack = (input: {
  apiUrl: string | null;
  timeoutMs: number;
  /**
   * a seam for a test that wants no real network socket; default: node's global WebSocket
   */
  socketFactory?: (input: {
    url: string;
    onFrame: (frame: string) => void;
    onClose: () => void;
  }) => SdkSlackSocket;
}): SdkSlack => {
  const apiUrl = input.apiUrl ?? SLACK_API_URL_DEFAULT;
  assertSlackApiUrlSafe({ apiUrl });

  const call = async <TOk>(call: {
    method: string;
    token: string;
    body: Record<string, unknown>;
    // slack reads some methods (history) from form fields only; the rest take json
    encoding?: 'form';
    asOk: (json: Record<string, unknown>) => TOk;
  }): Promise<SdkSlackOutcome<TOk>> => {
    // the timer covers the whole answer, body read included: a slack that sends its headers and
    // then stalls the body must time out too, never hang the send under a live claim
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), input.timeoutMs);
    try {
      const response = await fetch(`${apiUrl}/${call.method}`, {
        method: 'POST',
        headers: {
          authorization: `Bearer ${call.token}`,
          'content-type':
            call.encoding === 'form'
              ? 'application/x-www-form-urlencoded'
              : 'application/json; charset=utf-8',
        },
        body:
          call.encoding === 'form'
            ? new URLSearchParams(
                Object.entries(call.body).map(([key, value]) => [
                  key,
                  String(value),
                ]),
              ).toString()
            : JSON.stringify(call.body),
        signal: controller.signal,
      }).catch((error: unknown) =>
        error instanceof Error ? error : new Error(String(error)),
      );

      // the request failed before an answer: aborted = it left, unanswered; else it never left
      // .note = the abort is read from our own signal, never from the error's shape: an abort's
      //         DOMException may come from another realm, and a misread would call a post that may
      //         have landed safe to resend
      if (response instanceof Error) {
        if (controller.signal.aborted) return { kind: 'TIMEOUT' };
        return { kind: 'UNREACHABLE', reason: asFetchFaultReason(response) };
      }

      // slack's rate limit answers 429 with the wait in retry-after
      if (response.status === 429)
        return {
          kind: 'LIMITED',
          retryAfterS: Number(response.headers.get('retry-after') ?? '1') || 1,
        };
      if (!response.ok) return { kind: 'HTTP', status: response.status };

      // slack answers 200 with ok:false for its own refusals; a body that is not json reads as HTTP
      // .note = only a parse fault is absorbed; any other throw on the body read fails loud. the
      //         name is read, not the class: fetch's SyntaxError may come from another realm
      // a body that stalls past the timer is a TIMEOUT: the post left, and slack may have it
      const json: unknown = await response.json().catch((error: unknown) => {
        if (controller.signal.aborted) return BODY_ABORTED;
        if (!isSyntaxError(error)) throw error;
        return null;
      });
      if (json === BODY_ABORTED) return { kind: 'TIMEOUT' };
      if (!isJsonObject(json)) return { kind: 'HTTP', status: response.status };
      if (json.ok !== true)
        return { kind: 'NOT_OK', error: String(json.error ?? 'unknown_error') };
      return { kind: 'OK', ...call.asOk(json) };
    } finally {
      clearTimeout(timer);
    }
  };

  return {
    authTest: ({ token }) =>
      call({
        method: 'auth.test',
        token,
        body: {},
        asOk: (json) => ({
          team: String(json.team ?? ''),
          url: String(json.url ?? ''),
        }),
      }),
    postMessage: ({ token, channel, text, threadTs }) =>
      call({
        method: 'chat.postMessage',
        token,
        body: {
          channel,
          text,
          ...(threadTs ? { thread_ts: threadTs } : {}),
          // unfurl off only stops link previews; mentions are tamed by the caller, which escapes < > &
          unfurl_links: false,
          unfurl_media: false,
          // markup off: a seat's `*`, `_`, `~` and backticks (a glob, a code span) show as typed
          mrkdwn: false,
        },
        asOk: (json) => ({
          ts: String(json.ts ?? ''),
          // a post to a member id lands in a dm; slack names that dm's own id (`D…`)
          ...(typeof json.channel === 'string'
            ? { channel: json.channel }
            : {}),
          // a reply's own message names the thread it sits in
          ...(isJsonObject(json.message) &&
          typeof json.message.thread_ts === 'string'
            ? { threadTs: json.message.thread_ts }
            : {}),
        }),
      }),
    usersList: ({ token, cursor }) =>
      call({
        method: 'users.list',
        token,
        encoding: 'form',
        body: {
          limit: SLACK_LOOKUP_PAGE_LIMIT,
          ...(cursor ? { cursor } : {}),
        },
        asOk: (json) => ({
          users: asJsonObjects(json.members).map((member) => ({
            id: String(member.id ?? ''),
            name: String(member.name ?? ''),
            realName: String(member.real_name ?? ''),
            displayName: isJsonObject(member.profile)
              ? String(member.profile.display_name ?? '')
              : '',
            isBot: member.is_bot === true,
            isDeleted: member.deleted === true,
          })),
          nextCursor: asNextCursor(json),
        }),
      }),
    conversationsList: ({ token, cursor }) =>
      call({
        method: 'conversations.list',
        token,
        encoding: 'form',
        body: {
          types: 'public_channel',
          exclude_archived: true,
          limit: SLACK_LOOKUP_PAGE_LIMIT,
          ...(cursor ? { cursor } : {}),
        },
        asOk: (json) => ({
          channels: asJsonObjects(json.channels).map((channel) => ({
            id: String(channel.id ?? ''),
            name: String(channel.name ?? ''),
            topic: isJsonObject(channel.topic)
              ? String(channel.topic.value ?? '')
              : '',
            purpose: isJsonObject(channel.purpose)
              ? String(channel.purpose.value ?? '')
              : '',
            numMembers:
              typeof channel.num_members === 'number'
                ? channel.num_members
                : null,
            isMember: channel.is_member === true,
          })),
          nextCursor: asNextCursor(json),
        }),
      }),
    connectionsOpen: ({ token }) =>
      call({
        method: 'apps.connections.open',
        token,
        body: {},
        encoding: 'form',
        asOk: (json) => ({ url: String(json.url ?? '') }),
      }),
    conversationsHistory: ({ token, channel, latest, inclusive, limit }) =>
      call({
        method: 'conversations.history',
        token,
        body: { channel, latest, inclusive, limit },
        encoding: 'form',
        asOk: (json) => ({
          messages: asJsonObjects(json.messages).map((one) => {
            const botId = typeof one.bot_id === 'string' ? one.bot_id : null;
            return {
              ts: String(one.ts ?? ''),
              user: typeof one.user === 'string' ? one.user : null,
              botId,
              // only the app's own words are kept: they carry the seat address it signed with
              text:
                botId !== null && typeof one.text === 'string'
                  ? one.text
                  : null,
            };
          }),
        }),
      }),
    openSocket: (open) => {
      assertSlackSocketUrlSafe({ url: open.url });
      return (input.socketFactory ?? genSocketOfGlobal)(open);
    },
  };
};

/**
 * .what = opens a socket over node's global WebSocket
 * .why = node 22 ships it, so socket mode needs no new dependency (F42); where it is absent the
 *        refusal names the node to install
 */
const genSocketOfGlobal = (input: {
  url: string;
  onFrame: (frame: string) => void;
  onClose: () => void;
}): SdkSlackSocket => {
  const Socket: typeof WebSocket | undefined = globalThis.WebSocket;
  if (!Socket)
    throw new ConstraintError(
      'slack socket mode needs a global WebSocket, which this node lacks',
      {
        node: process.version,
        hint: 'run the grove daemon on node 22 or newer',
      },
    );
  const socket = new Socket(input.url);
  socket.addEventListener('message', (event) => {
    if (typeof event.data === 'string') input.onFrame(event.data);
  });
  socket.addEventListener('close', () => input.onClose());
  socket.addEventListener('error', () => input.onClose());
  return {
    send: (frame) => socket.send(frame),
    close: () => socket.close(),
  };
};

/**
 * .what = refuses a socket url that is not slack's own, or a loopback test server
 * .why = the url comes from slack's answer; a check at the boundary keeps a forged answer from
 *        pointing the receiver at another host
 */
const assertSlackSocketUrlSafe = (input: { url: string }): void => {
  const url = asUrlOrNull({ raw: input.url });
  const isSlack =
    url?.protocol === 'wss:' &&
    (url.hostname === 'slack.com' || url.hostname.endsWith('.slack.com'));
  const isLoopback =
    url?.protocol === 'ws:' &&
    (url.hostname === '127.0.0.1' || url.hostname === 'localhost');
  if (isSlack || isLoopback) return;
  throw new ConstraintError(
    'the slack socket url must be wss on slack.com or a loopback test server',
    { hint: 'unset PHONE_SLACK_API_URL' },
  );
};

/**
 * .what = the json objects of an untyped list, with any other item dropped
 * .why = slack's answer is untyped json; each item is narrowed where it is read, never cast
 */
const asJsonObjects = (value: unknown): Record<string, unknown>[] =>
  Array.isArray(value) ? value.filter(isJsonObject) : [];

/**
 * .what = the cursor of the next page, or null on the last
 * .why = slack ends the pages with an empty `next_cursor`, never an absent page
 */
const asNextCursor = (json: Record<string, unknown>): string | null => {
  if (!isJsonObject(json.response_metadata)) return null;
  const cursor = json.response_metadata.next_cursor;
  return typeof cursor === 'string' && cursor !== '' ? cursor : null;
};

/**
 * .what = the parsed url, or null when the value is not a url
 * .why = `URL.canParse` lands only in node 18.17, and the engine range admits 18.0; the url
 *        constructor's `ERR_INVALID_URL` is the one error read as "not a url", every other
 *        rethrown. the code, not `instanceof TypeError`, since node's TypeError is of another realm
 *        than a vm sandbox's
 */
const asUrlOrNull = (input: { raw: string }): URL | null => {
  try {
    return new URL(input.raw);
  } catch (error) {
    if (asErrorCode({ error }) === 'ERR_INVALID_URL') return null;
    throw error;
  }
};

/**
 * .what = refuses an api url that could carry the token anywhere but slack
 * .why = the loopback seam exists for tests; a url to another host would hand the token to it
 */
const assertSlackApiUrlSafe = (input: { apiUrl: string }): void => {
  // a value that is not a url at all is refused by name, never as a bare TypeError
  const url = asUrlOrNull({ raw: input.apiUrl });
  if (!url)
    throw new SdkSlackApiUrlError({
      reason: 'the slack api url is not a url',
      apiUrl: input.apiUrl,
    });

  const isSlack = url.protocol === 'https:' && url.hostname === 'slack.com';
  const isLoopback =
    url.protocol === 'http:' &&
    (url.hostname === '127.0.0.1' || url.hostname === 'localhost');
  if (isSlack || isLoopback) return;
  throw new SdkSlackApiUrlError({
    reason:
      'the slack api url must be https://slack.com/api or a loopback test server',
    apiUrl: input.apiUrl,
  });
};

/**
 * .what = the refusal of an api url the sdk will not send a token to
 * .why = a caller that renders its own refusals tells this one apart by class, and reads the
 *        reason and the url as fields rather than parse them out of the message
 */
export class SdkSlackApiUrlError extends ConstraintError {
  public readonly reason: string;
  public readonly apiUrl: string;
  constructor(input: { reason: string; apiUrl: string }) {
    super(input.reason, {
      apiUrl: input.apiUrl,
      hint: 'unset PHONE_SLACK_API_URL',
    });
    this.reason = input.reason;
    this.apiUrl = input.apiUrl;
  }
}

/**
 * .what = a plain reason for a fetch that never got an answer, with no url or token in it
 * .why = the reason lands on a FAULTED text a human reads; a raw fetch error can carry the url,
 *        so only its errno code is kept
 */
const asFetchFaultReason = (error: Error): string => {
  const cause: unknown = 'cause' in error ? error.cause : null;
  const code =
    isJsonObject(cause) && typeof cause.code === 'string' ? cause.code : null;
  return code ? `network: ${code}` : 'network: no answer';
};

/**
 * .what = is this value a plain object, whose fields may be read by name
 * .why = slack's answer is untyped json; each field is narrowed where it is read, never cast
 */
const isJsonObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/**
 * .what = is this thrown value a json parse fault
 * .why = the class is not compared: fetch's SyntaxError may come from another realm
 */
const isSyntaxError = (value: unknown): boolean =>
  typeof value === 'object' &&
  value !== null &&
  'name' in value &&
  value.name === 'SyntaxError';
