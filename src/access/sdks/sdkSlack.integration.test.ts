import { ConstraintError } from 'helpful-errors';
import { createServer, type IncomingMessage, type ServerResponse } from 'http';
import type { AddressInfo } from 'net';
import { getError, given, then, useBeforeAll, useThen, when } from 'test-fns';

import { genSdkSlack } from './sdkSlack';

const TOKEN = 'fake-slack-bot-token-token-of-the-loopback';

/**
 * .mock = slack's web api, answered by a loopback http server (the fetch path itself is real)
 * .why = the fault paths (429, a non-json body, a slow answer, a dropped socket) are ones slack
 *        will not emit on demand; the vision's case 5 and 6 demos rest on them
 * .real = `sdkSlack.live.integration.test.ts`, the real auth.test and chat.postMessage against a
 *         live workspace, red with its command until a human provisions the keys
 */

/**
 * .what = a real http server on loopback that answers each slack call as told, and records each one
 * .why = the sdk's fault paths (429, a non-json body, a slow answer) are ones slack will not emit on
 *        demand; a loopback proves the real fetch path end to end, with no mock
 */
const genLoopback = async (input: {
  answer: (res: ServerResponse) => void;
}): Promise<{
  url: string;
  calls: { path: string; authorization: string; body: unknown }[];
  close: () => Promise<void>;
}> => {
  const calls: { path: string; authorization: string; body: unknown }[] = [];
  const server = createServer((req: IncomingMessage, res: ServerResponse) => {
    const chunks: Buffer[] = [];
    req.on('data', (chunk: Buffer) => chunks.push(chunk));
    req.on('end', () => {
      const raw = Buffer.concat(chunks).toString('utf8');
      // a read method is sent as form fields, the rest as json
      const isForm = String(req.headers['content-type'] ?? '').startsWith(
        'application/x-www-form-urlencoded',
      );
      calls.push({
        path: req.url ?? '',
        authorization: String(req.headers.authorization ?? ''),
        body: isForm
          ? Object.fromEntries(new URLSearchParams(raw))
          : JSON.parse(raw || 'null'),
      });
      input.answer(res);
    });
  });
  await new Promise<void>((done) => server.listen(0, '127.0.0.1', done));
  const { port } = server.address() as AddressInfo; // .note = a listen on a port always yields AddressInfo
  return {
    url: `http://127.0.0.1:${port}/api`,
    calls,
    close: () =>
      new Promise<void>((done) => {
        server.closeAllConnections();
        server.close(() => done());
      }),
  };
};

const asJsonAnswer =
  (input: { status: number; body: string; headers?: Record<string, string> }) =>
  (res: ServerResponse) => {
    res.writeHead(input.status, {
      'content-type': 'application/json',
      ...input.headers,
    });
    res.end(input.body);
  };

describe('sdkSlack', () => {
  given('[case1] slack answers ok', () => {
    const loopback = useBeforeAll(() =>
      genLoopback({
        answer: asJsonAnswer({
          status: 200,
          body: JSON.stringify({
            ok: true,
            team: 'sandpine',
            url: 'https://sandpine.slack.com/',
            ts: '1700000000.000100',
          }),
        }),
      }),
    );
    afterAll(() => loopback.close());

    when('[t0] auth.test is called', () => {
      const result = useThen('it answers', () =>
        genSdkSlack({ apiUrl: loopback.url, timeoutMs: 5_000 }).authTest({
          token: TOKEN,
        }),
      );

      then('it returns the team and url', () => {
        expect(result).toEqual({
          kind: 'OK',
          team: 'sandpine',
          url: 'https://sandpine.slack.com/',
        });
      });

      then('the token rides only as a bearer header, to auth.test', () => {
        const call = loopback.calls[0]!;
        expect(call.path).toEqual('/api/auth.test');
        expect(call.authorization).toEqual(`Bearer ${TOKEN}`);
        expect(JSON.stringify(call.body)).not.toContain(TOKEN);
      });
    });

    when('[t1] chat.postMessage is called with a thread', () => {
      const result = useThen('it answers', () =>
        genSdkSlack({ apiUrl: loopback.url, timeoutMs: 5_000 }).postMessage({
          token: TOKEN,
          channel: 'U0BERT',
          text: 'the lesson board is booked',
          threadTs: '1700000000.000001',
        }),
      );

      then('it returns the ts of the post', () => {
        expect(result).toEqual({ kind: 'OK', ts: '1700000000.000100' });
      });

      then(
        'the body carries the words byte for byte, the thread, no unfurl, and no markup',
        () => {
          const call = loopback.calls.find((one) =>
            one.path.endsWith('/chat.postMessage'),
          )!;
          expect(call.body).toEqual({
            channel: 'U0BERT',
            text: 'the lesson board is booked',
            thread_ts: '1700000000.000001',
            unfurl_links: false,
            unfurl_media: false,
            mrkdwn: false,
          });
        },
      );
    });

    when('[t2] chat.postMessage is called with no thread', () => {
      useThen('it answers', () =>
        genSdkSlack({ apiUrl: loopback.url, timeoutMs: 5_000 }).postMessage({
          token: TOKEN,
          channel: 'U0BERT',
          text: 'a fresh text',
          threadTs: null,
        }),
      );

      then('the body names no thread', () => {
        const call = loopback.calls.filter((one) =>
          one.path.endsWith('/chat.postMessage'),
        )[1]!;
        expect(call.body).not.toHaveProperty('thread_ts');
      });
    });
  });

  given(
    '[case1b] slack answers ok for a reply, whose message names its thread',
    () => {
      const loopback = useBeforeAll(() =>
        genLoopback({
          answer: asJsonAnswer({
            status: 200,
            body: JSON.stringify({
              ok: true,
              ts: '1700000000.000200',
              message: { thread_ts: '1700000000.000001' },
            }),
          }),
        }),
      );
      afterAll(() => loopback.close());

      when('[t0] chat.postMessage is called with a thread', () => {
        const result = useThen('it answers', () =>
          genSdkSlack({ apiUrl: loopback.url, timeoutMs: 5_000 }).postMessage({
            token: TOKEN,
            channel: 'U0BERT',
            text: 'a reply',
            threadTs: '1700000000.000001',
          }),
        );

        then('it returns the ts of the reply and the thread it sits in', () => {
          expect(result).toEqual({
            kind: 'OK',
            ts: '1700000000.000200',
            threadTs: '1700000000.000001',
          });
        });
      });
    },
  );

  given('[case2] slack refuses with ok:false', () => {
    const loopback = useBeforeAll(() =>
      genLoopback({
        answer: asJsonAnswer({
          status: 200,
          body: JSON.stringify({ ok: false, error: 'channel_not_found' }),
        }),
      }),
    );
    afterAll(() => loopback.close());

    when('[t0] a post is sent', () => {
      const result = useThen('it answers', () =>
        genSdkSlack({ apiUrl: loopback.url, timeoutMs: 5_000 }).postMessage({
          token: TOKEN,
          channel: 'C0TYPO',
          text: 'hi',
          threadTs: null,
        }),
      );

      then('it returns NOT_OK with slack’s error word', () => {
        expect(result).toEqual({ kind: 'NOT_OK', error: 'channel_not_found' });
      });
    });
  });

  given('[case3] slack rate-limits the call', () => {
    const loopback = useBeforeAll(() =>
      genLoopback({
        answer: asJsonAnswer({
          status: 429,
          body: '{}',
          headers: { 'retry-after': '7' },
        }),
      }),
    );
    afterAll(() => loopback.close());

    when('[t0] a post is sent', () => {
      const result = useThen('it answers', () =>
        genSdkSlack({ apiUrl: loopback.url, timeoutMs: 5_000 }).postMessage({
          token: TOKEN,
          channel: 'U0BERT',
          text: 'hi',
          threadTs: null,
        }),
      );

      then('it returns LIMITED with the wait slack named', () => {
        expect(result).toEqual({ kind: 'LIMITED', retryAfterS: 7 });
      });
    });
  });

  given('[case4] slack answers with no usable json', () => {
    const loopbackOf500 = useBeforeAll(() =>
      genLoopback({ answer: asJsonAnswer({ status: 500, body: 'oops' }) }),
    );
    const loopbackOfHtml = useBeforeAll(() =>
      genLoopback({ answer: asJsonAnswer({ status: 200, body: '<html>' }) }),
    );
    afterAll(async () => {
      await loopbackOf500.close();
      await loopbackOfHtml.close();
    });

    when('[t0] the answer is a 500', () => {
      const result = useThen('it answers', () =>
        genSdkSlack({ apiUrl: loopbackOf500.url, timeoutMs: 5_000 }).authTest({
          token: TOKEN,
        }),
      );

      then('it returns HTTP 500', () => {
        expect(result).toEqual({ kind: 'HTTP', status: 500 });
      });
    });

    when('[t1] the answer is a 200 that is not json', () => {
      const result = useThen('it answers', () =>
        genSdkSlack({ apiUrl: loopbackOfHtml.url, timeoutMs: 5_000 }).authTest({
          token: TOKEN,
        }),
      );

      then('it returns HTTP 200, never a thrown parse', () => {
        expect(result).toEqual({ kind: 'HTTP', status: 200 });
      });
    });
  });

  given('[case5] slack takes longer than the timeout', () => {
    const loopback = useBeforeAll(() =>
      genLoopback({
        answer: (res) => {
          // the late answer never keeps the suite alive once the connection is gone
          setTimeout(() => {
            if (!res.destroyed)
              asJsonAnswer({ status: 200, body: '{"ok":true}' })(res);
          }, 2_000).unref();
        },
      }),
    );
    afterAll(() => loopback.close());

    when('[t0] a post is sent with a short timeout', () => {
      const result = useThen('it answers', () =>
        genSdkSlack({ apiUrl: loopback.url, timeoutMs: 200 }).postMessage({
          token: TOKEN,
          channel: 'U0BERT',
          text: 'hi',
          threadTs: null,
        }),
      );

      then('it returns TIMEOUT: the post left, and slack may have it', () => {
        expect(result).toEqual({ kind: 'TIMEOUT' });
      });
    });
  });

  given(
    '[case10] slack sends its headers at once, then stalls the body past the timeout',
    () => {
      const loopback = useBeforeAll(() =>
        genLoopback({
          answer: (res) => {
            // headers and a first byte now; the rest never comes before the timeout
            res.writeHead(200, { 'content-type': 'application/json' });
            res.write('{"ok":');
            setTimeout(() => {
              if (!res.destroyed) res.end('true}');
            }, 2_000).unref();
          },
        }),
      );
      afterAll(() => loopback.close());

      when('[t0] a post is sent with a short timeout', () => {
        const result = useThen('it answers', () =>
          genSdkSlack({ apiUrl: loopback.url, timeoutMs: 200 }).postMessage({
            token: TOKEN,
            channel: 'U0BERT',
            text: 'hi',
            threadTs: null,
          }),
        );

        then(
          'it returns TIMEOUT, never a hang: the post left, and slack may have it',
          () => {
            expect(result).toEqual({ kind: 'TIMEOUT' });
          },
        );
      });
    },
  );

  given('[case6] no server answers at the url', () => {
    const closedUrl = useBeforeAll(async () => {
      const loopback = await genLoopback({ answer: () => undefined });
      await loopback.close();
      return { url: loopback.url };
    });

    when('[t0] a post is sent', () => {
      const result = useThen('it answers', () =>
        genSdkSlack({ apiUrl: closedUrl.url, timeoutMs: 5_000 }).postMessage({
          token: TOKEN,
          channel: 'U0BERT',
          text: 'hi',
          threadTs: null,
        }),
      );

      then(
        'it returns UNREACHABLE: the post never left, so a resend is safe',
        () => {
          expect(result.kind).toEqual('UNREACHABLE');
        },
      );

      then(
        'the reason names the network fault, and never the token or url',
        () => {
          const reason = result.kind === 'UNREACHABLE' ? result.reason : '';
          expect(reason).toMatch(/^network: /);
          expect(reason).not.toContain(TOKEN);
          expect(reason).not.toContain('127.0.0.1');
        },
      );
    });
  });

  given('[case8] the reply leg calls: socket mode open and history', () => {
    const loopback = useBeforeAll(() =>
      genLoopback({
        answer: asJsonAnswer({
          status: 200,
          body: JSON.stringify({
            ok: true,
            url: 'wss://wss-primary.slack.com/link/?ticket=fake',
            messages: [
              {
                ts: '1764460800.000100',
                user: 'U0FAKEBOT01',
                bot_id: 'B0FAKE',
                text: 'pr #42\n— phone://grove=bert-laptop/tree=svc-lessons/clone=mechanic',
              },
              { ts: '1764460700.000050', user: 'U0FAKEBERT1', text: 'a body' },
            ],
          }),
        }),
      }),
    );
    afterAll(() => loopback.close());

    when('[t0] apps.connections.open is called with the app token', () => {
      const result = useThen('it answers', () =>
        genSdkSlack({ apiUrl: loopback.url, timeoutMs: 5_000 }).connectionsOpen(
          {
            token: 'xapp-test-0000-token-of-the-loopback',
          },
        ),
      );

      then('it returns the socket url', () => {
        expect(result).toEqual({
          kind: 'OK',
          url: 'wss://wss-primary.slack.com/link/?ticket=fake',
        });
      });

      then('the token rides only as a bearer header', () => {
        const call = loopback.calls.find((one) =>
          one.path.endsWith('/apps.connections.open'),
        )!;
        expect(call.authorization).toEqual(
          'Bearer xapp-test-0000-token-of-the-loopback',
        );
        expect(JSON.stringify(call.body)).not.toContain('xapp-');
      });
    });

    when('[t1] conversations.history is called', () => {
      const result = useThen('it answers', () =>
        genSdkSlack({
          apiUrl: loopback.url,
          timeoutMs: 5_000,
        }).conversationsHistory({
          token: TOKEN,
          channel: 'D0FAKEBERT1',
          latest: '1764461000.000300',
          inclusive: false,
          limit: 20,
        }),
      );

      then(
        'it returns the messages, cut to ts, user, bot id, and the app post words',
        () => {
          expect(result).toEqual({
            kind: 'OK',
            messages: [
              {
                ts: '1764460800.000100',
                user: 'U0FAKEBOT01',
                botId: 'B0FAKE',
                text: 'pr #42\n— phone://grove=bert-laptop/tree=svc-lessons/clone=mechanic',
              },
              {
                ts: '1764460700.000050',
                user: 'U0FAKEBERT1',
                botId: null,
                text: null,
              },
            ],
          });
        },
      );

      then('a human line keeps no words, only the app post does', () => {
        expect(JSON.stringify(result)).not.toContain('a body');
      });

      then(
        'the call is form fields: latest, not inclusive, a small limit',
        () => {
          const call = loopback.calls.find((one) =>
            one.path.endsWith('/conversations.history'),
          )!;
          expect(call.body).toEqual({
            channel: 'D0FAKEBERT1',
            latest: '1764461000.000300',
            inclusive: 'false',
            limit: '20',
          });
        },
      );
    });
  });

  given('[case9] the socket mode socket', () => {
    when('[t0] the socket url is not slack and not loopback', () => {
      then('it refuses before any connection', async () => {
        const sdk = genSdkSlack({ apiUrl: null, timeoutMs: 5_000 });
        const error = await getError(async () =>
          sdk.openSocket({
            url: 'wss://evil.example.com/link',
            onFrame: () => {},
            onClose: () => {},
          }),
        );
        expect(error).toBeInstanceOf(ConstraintError);
        expect(error.message).toContain('the slack socket url must be');
      });
    });

    when('[t1] a socket factory is given', () => {
      then('the sdk opens the socket through it, and passes frames', () => {
        const frames: string[] = [];
        const sent: string[] = [];
        const sdk = genSdkSlack({
          apiUrl: null,
          timeoutMs: 5_000,
          socketFactory: (open) => {
            open.onFrame('{"type":"hello"}');
            return { send: (frame) => sent.push(frame), close: () => {} };
          },
        });
        const socket = sdk.openSocket({
          url: 'wss://wss-primary.slack.com/link',
          onFrame: (frame) => frames.push(frame),
          onClose: () => {},
        });
        socket.send('{"envelope_id":"e"}');
        expect(frames).toEqual(['{"type":"hello"}']);
        expect(sent).toEqual(['{"envelope_id":"e"}']);
      });
    });

    when('[t2] node has no global WebSocket', () => {
      then('it refuses loud, with node 22 named', async () => {
        const original = Object.getOwnPropertyDescriptor(
          globalThis,
          'WebSocket',
        );
        // .note = deliberate mutation: the global is removed for this call, then restored
        Object.defineProperty(globalThis, 'WebSocket', {
          value: undefined,
          configurable: true,
          writable: true,
        });
        const error = await getError(async () =>
          genSdkSlack({ apiUrl: null, timeoutMs: 5_000 }).openSocket({
            url: 'wss://wss-primary.slack.com/link',
            onFrame: () => {},
            onClose: () => {},
          }),
        ).finally(() => {
          if (original)
            Object.defineProperty(globalThis, 'WebSocket', original);
        });
        expect(error).toBeInstanceOf(ConstraintError);
        expect((error as ConstraintError).metadata?.hint).toContain('node 22');
      });
    });
  });

  given('[case7] an api url outside slack and loopback', () => {
    when('[t0] the sdk is built against it', () => {
      then('it refuses, so the token can never reach that host', async () => {
        const error = await getError(async () =>
          genSdkSlack({
            apiUrl: 'https://slack.example.com/api',
            timeoutMs: 5_000,
          }),
        );
        expect(error).toBeInstanceOf(ConstraintError);
        expect(error.message).toContain('https://slack.com/api');
      });

      then('plain http to slack is refused too', async () => {
        const error = await getError(async () =>
          genSdkSlack({ apiUrl: 'http://slack.com/api', timeoutMs: 5_000 }),
        );
        expect(error).toBeInstanceOf(ConstraintError);
      });

      then(
        'a value that is not a url is refused by name, with the fix',
        async () => {
          const error = await getError(async () =>
            genSdkSlack({ apiUrl: 'slack dot com', timeoutMs: 5_000 }),
          );
          expect(error).toBeInstanceOf(ConstraintError);
          expect(error.message).toContain('is not a url');
          expect(error.message).toContain('unset PHONE_SLACK_API_URL');
        },
      );
    });
  });
});
