import { createHash } from 'crypto';
import { MalfunctionError } from 'helpful-errors';
import { createServer, type Server } from 'http';
import type { AddressInfo } from 'net';
import type { Duplex } from 'stream';

const WEBSOCKET_GUID = '258EAFA5-E914-47DA-95CA-C5AB0DC85B11';

/**
 * .what = one unmasked text frame, as a websocket server sends it
 * .note = small frames only: the length is one byte, or 126 and two bytes
 */
const asFrameOfServer = (input: { text: string }): Buffer => {
  const body = Buffer.from(input.text, 'utf8');
  const head =
    body.length < 126
      ? Buffer.from([0x81, body.length])
      : Buffer.from([0x81, 126, body.length >> 8, body.length & 0xff]);
  return Buffer.concat([head, body]);
};

/**
 * .what = the text frames in a chunk a websocket client sent; each masked payload is unmasked
 * .note = control frames (close, ping) are skipped; a chunk carries whole frames, as a small ack does
 * .note = deliberate mutation: a byte cursor (`at`, `length`, `offset`) walks the wire format, and
 *         the unmask xors a fresh copy of the payload in place; naught outside this walk is touched
 */
const asFramesOfClient = (input: { chunk: Buffer }): string[] => {
  const frames: string[] = [];
  let at = 0;
  while (at + 2 <= input.chunk.length) {
    const opcode = input.chunk[at]! & 0x0f;
    let length = input.chunk[at + 1]! & 0x7f;
    let offset = at + 2;
    if (length === 126) {
      length = input.chunk.readUInt16BE(offset);
      offset += 2;
    }
    const mask = input.chunk.subarray(offset, offset + 4);
    offset += 4;
    const payload = Buffer.from(input.chunk.subarray(offset, offset + length));
    for (let i = 0; i < payload.length; i += 1) payload[i] = payload[i]! ^ mask[i % 4]!;
    if (opcode === 1) frames.push(payload.toString('utf8'));
    at = offset + length;
  }
  return frames;
};

/**
 * .what = the json object a request body carries, or an empty object for an empty body
 * .why = the phone posts a json object; any other shape is a defect in the call, and fails loud
 */
const asJsonObjectOrEmpty = (input: { raw: string }): Record<string, unknown> => {
  if (!input.raw) return {};
  const parsed: unknown = JSON.parse(input.raw);
  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed))
    throw new MalfunctionError('genSlackLoopback: a request body is not a json object', {
      head: input.raw.slice(0, 80),
      hint: 'the phone posts a json object to slack; read the caller that built this body',
    });
  return Object.fromEntries(Object.entries(parsed));
};

/**
 * .what = one request the loopback slack took: the api method, the bearer token, the json body
 */
export interface SlackLoopbackCall {
  method: string;
  token: string | null;
  body: Record<string, unknown>;
}

/**
 * .what = how the loopback slack answers one call: a slack json body, an http status, or naught
 * .note = `hang` leaves the call open past the client's timeout, as a slack that never answers
 */
export type SlackLoopbackAnswer =
  | { kind: 'json'; body: Record<string, unknown> }
  | { kind: 'status'; status: number; retryAfterS?: number }
  | { kind: 'hang' };

/**
 * .what = a loopback slack web api, for the phone's acceptance journeys
 * .why = slack cannot be made to refuse, rate limit, or go quiet on demand; the phone's
 *        PHONE_SLACK_API_URL seam admits only a loopback host, so the token can reach naught else
 *
 * .mock = the slack web api (auth.test, chat.postMessage)
 * .why = the fault paths and the refusals the journeys walk cannot be emitted by real slack on demand
 * .real = src/access/sdks/sdkSlack.live.integration.test.ts: auth.test and one dm, against the live workspace
 *
 * .note = each method answers from a queue the journey sets; an empty queue answers the default:
 *         ok for auth.test (the team of the token, by `teamOfToken`, else sandpine), and an ok post with the next ts for chat.postMessage
 */
export const genSlackLoopback = async (
  input: { teamOfToken?: Record<string, string> } = {},
): Promise<{
  apiUrl: string;
  getAllCalls: () => SlackLoopbackCall[];
  setAnswers: (input: { method: string; answers: SlackLoopbackAnswer[] }) => void;
  /**
   * the socket mode side: the frames the app sent (its acks), a frame to push to the app, and how many sockets are open
   */
  socket: {
    getAllFrames: () => string[];
    send: (frame: Record<string, unknown>) => void;
    getCount: () => number;
  };
  stop: () => Promise<void>;
}> => {
  // .note = deliberate mutation: the loopback is a live server; each request appends its call, takes
  //         the next queued answer, and parks a hang until stop, as a real slack would answer in turn
  const calls: SlackLoopbackCall[] = [];
  const queues: Record<string, SlackLoopbackAnswer[]> = {};
  const hangs: { end: () => void }[] = [];
  const tsCount = { value: 0 };
  const socketsOpen: Duplex[] = [];
  const framesOfApp: string[] = [];
  // the port is known once the server listens; the default socket url reads it at call time
  const port = { value: 0 };

  const server: Server = createServer((request, response) => {
    const chunks: Buffer[] = [];
    request.on('data', (chunk: Buffer) => chunks.push(chunk));
    request.on('end', () => {
      const method = (request.url ?? '').replace(/^\/api\//, '').replace(/^\//, '');
      const raw = Buffer.concat(chunks).toString('utf8');
      // a read method takes a form, a write takes json; slack answers either
      const isForm = String(request.headers['content-type'] ?? '').startsWith(
        'application/x-www-form-urlencoded',
      );
      const body: Record<string, unknown> = isForm
        ? Object.fromEntries(new URLSearchParams(raw))
        : asJsonObjectOrEmpty({ raw });
      const token = (request.headers.authorization ?? '').replace(/^Bearer /, '') || null;
      calls.push({ method, token, body });

      const team = (token ? input.teamOfToken?.[token] : null) ?? 'sandpine';
      const answer =
        queues[method]?.shift() ??
        asAnswerDefault({ method, tsCount, team, socketUrl: `ws://127.0.0.1:${port.value}/socket` });
      if (answer.kind === 'hang') {
        hangs.push({ end: () => response.destroy() });
        return;
      }
      if (answer.kind === 'status') {
        response.writeHead(answer.status, {
          ...(answer.retryAfterS ? { 'retry-after': String(answer.retryAfterS) } : {}),
        });
        response.end();
        return;
      }
      response.writeHead(200, { 'content-type': 'application/json' });
      response.end(JSON.stringify(answer.body));
    });
  });
  // a websocket upgrade is the socket mode leg: a hello goes out, and each text frame in is kept
  server.on('upgrade', (request, socket) => {
    const key = String(request.headers['sec-websocket-key'] ?? '');
    const accept = createHash('sha1').update(`${key}${WEBSOCKET_GUID}`).digest('base64');
    socket.write(
      [
        'HTTP/1.1 101 Upgrade',
        'Upgrade: websocket',
        'Connection: Upgrade',
        `Sec-WebSocket-Accept: ${accept}`,
        '',
        '',
      ].join('\r\n'),
    );
    socketsOpen.push(socket);
    socket.on('data', (chunk: Buffer) => {
      asFramesOfClient({ chunk }).forEach((frame) => framesOfApp.push(frame));
      // a close frame from the client is answered with a close frame, then the socket ends, as a server does
      if ((chunk[0]! & 0x0f) === 8) {
        socket.write(Buffer.from([0x88, 0x00]));
        socket.end();
      }
    });
    socket.on('close', () => {
      const at = socketsOpen.indexOf(socket);
      if (at >= 0) socketsOpen.splice(at, 1);
    });
    socket.on('error', () => {});
    socket.write(asFrameOfServer({ text: JSON.stringify({ type: 'hello' }) }));
  });
  await new Promise<void>((settle) => server.listen(0, '127.0.0.1', () => settle()));
  port.value = (server.address() as AddressInfo).port;

  return {
    apiUrl: `http://127.0.0.1:${port.value}/api`,
    getAllCalls: () => [...calls],
    setAnswers: ({ method, answers }) => {
      queues[method] = [...answers];
    },
    socket: {
      getAllFrames: () => [...framesOfApp],
      send: (frame) =>
        socketsOpen.forEach((one) =>
          one.write(asFrameOfServer({ text: JSON.stringify(frame) })),
        ),
      getCount: () => socketsOpen.length,
    },
    stop: async () => {
      socketsOpen.forEach((one) => one.destroy());
      hangs.forEach((hang) => hang.end());
      await new Promise<void>((settle) => server.close(() => settle()));
    },
  };
};

/**
 * .what = the answer a method gives when the journey set none: what a healthy slack says
 * .note = deliberate mutation: each ok post takes the next ts, as slack's own clock would
 */
const asAnswerDefault = (input: {
  method: string;
  tsCount: { value: number };
  team: string;
  socketUrl: string;
}): SlackLoopbackAnswer => {
  if (input.method === 'apps.connections.open')
    return { kind: 'json', body: { ok: true, url: input.socketUrl } };
  if (input.method === 'conversations.history')
    return { kind: 'json', body: { ok: true, messages: [] } };
  if (input.method === 'auth.test')
    return {
      kind: 'json',
      body: { ok: true, team: input.team, url: `https://${input.team}.slack.com/` },
    };
  if (input.method === 'chat.postMessage') {
    input.tsCount.value += 1;
    return {
      kind: 'json',
      body: { ok: true, ts: `1764460800.${String(input.tsCount.value).padStart(6, '0')}` },
    };
  }
  return { kind: 'json', body: { ok: false, error: 'unknown_method' } };
};
