import { createServer, type IncomingMessage, type ServerResponse } from 'http';
import type { AddressInfo } from 'net';
import { given, then, useBeforeAll, useThen, when } from 'test-fns';

import { genSdkSlack } from './sdkSlack';

const TOKEN = 'fake-slack-bot-token-token-of-the-lookup';

/**
 * .mock = slack's web api, answered by a loopback http server (the fetch path itself is real)
 * .why = the rate limit and the refusals are ones slack will not emit on demand
 * .real = `sdkSlack.live.integration.test.ts`, the real calls against a live workspace
 */

/**
 * .what = a loopback that answers each call as told, and records its path, bearer, and form body
 */
const genLoopback = async (input: {
  answer: (res: ServerResponse) => void;
}): Promise<{
  url: string;
  calls: {
    path: string;
    authorization: string;
    contentType: string;
    form: Record<string, string>;
  }[];
  close: () => Promise<void>;
}> => {
  const calls: {
    path: string;
    authorization: string;
    contentType: string;
    form: Record<string, string>;
  }[] = [];
  const server = createServer((req: IncomingMessage, res: ServerResponse) => {
    const chunks: Buffer[] = [];
    req.on('data', (chunk: Buffer) => chunks.push(chunk));
    req.on('end', () => {
      calls.push({
        path: req.url ?? '',
        authorization: String(req.headers.authorization ?? ''),
        contentType: String(req.headers['content-type'] ?? ''),
        form: Object.fromEntries(
          new URLSearchParams(Buffer.concat(chunks).toString('utf8')),
        ),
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

describe('sdkSlack lookups', () => {
  given('[case1] slack answers a page of members, with a next cursor', () => {
    const loopback = useBeforeAll(() =>
      genLoopback({
        answer: asJsonAnswer({
          status: 200,
          body: JSON.stringify({
            ok: true,
            members: [
              {
                id: 'U0FAKEBERT1',
                name: 'bert',
                real_name: 'Bert Rivers',
                deleted: false,
                is_bot: false,
                profile: { display_name: 'Bertie' },
              },
              { id: 'U0FAKEREEF1', name: 'reef', deleted: true, is_bot: true },
            ],
            response_metadata: { next_cursor: 'dXNlcjpVMDYx' },
          }),
        }),
      }),
    );
    afterAll(() => loopback.close());

    when('[t0] users.list is called with a cursor', () => {
      const result = useThen('it answers', () =>
        genSdkSlack({ apiUrl: loopback.url, timeoutMs: 5_000 }).usersList({
          token: TOKEN,
          cursor: 'dXNlcjpVMDAw',
        }),
      );

      then('it returns each member and the next cursor', () => {
        expect(result).toEqual({
          kind: 'OK',
          users: [
            {
              id: 'U0FAKEBERT1',
              name: 'bert',
              realName: 'Bert Rivers',
              displayName: 'Bertie',
              isBot: false,
              isDeleted: false,
            },
            {
              id: 'U0FAKEREEF1',
              name: 'reef',
              realName: '',
              displayName: '',
              isBot: true,
              isDeleted: true,
            },
          ],
          nextCursor: 'dXNlcjpVMDYx',
        });
      });

      then('the call is a form of limit 200 and the cursor', () => {
        const call = loopback.calls[0]!;
        expect(call.path).toEqual('/api/users.list');
        expect(call.contentType).toEqual('application/x-www-form-urlencoded');
        expect(call.form).toEqual({ limit: '200', cursor: 'dXNlcjpVMDAw' });
      });

      then('the token rides only as a bearer header', () => {
        const call = loopback.calls[0]!;
        expect(call.authorization).toEqual(`Bearer ${TOKEN}`);
        expect(JSON.stringify(call.form)).not.toContain(TOKEN);
        expect(call.path).not.toContain(TOKEN);
      });
    });
  });

  given(
    '[case2] slack answers the last page of channels, with an empty cursor',
    () => {
      const loopback = useBeforeAll(() =>
        genLoopback({
          answer: asJsonAnswer({
            status: 200,
            body: JSON.stringify({
              ok: true,
              channels: [
                {
                  id: 'C0FAKERELS1',
                  name: 'releases',
                  is_member: true,
                  num_members: 12,
                  topic: { value: 'ship notes' },
                  purpose: { value: 'releases of the app' },
                },
                { id: 'C0FAKELSNS1', name: 'lessons' },
              ],
              response_metadata: { next_cursor: '' },
            }),
          }),
        }),
      );
      afterAll(() => loopback.close());

      when('[t0] conversations.list is called with no cursor', () => {
        const result = useThen('it answers', () =>
          genSdkSlack({
            apiUrl: loopback.url,
            timeoutMs: 5_000,
          }).conversationsList({ token: TOKEN, cursor: null }),
        );

        then('it returns each channel, and no next cursor', () => {
          expect(result).toEqual({
            kind: 'OK',
            channels: [
              {
                id: 'C0FAKERELS1',
                name: 'releases',
                topic: 'ship notes',
                purpose: 'releases of the app',
                numMembers: 12,
                isMember: true,
              },
              {
                id: 'C0FAKELSNS1',
                name: 'lessons',
                topic: '',
                purpose: '',
                numMembers: null,
                isMember: false,
              },
            ],
            nextCursor: null,
          });
        });

        then('the call asks for public channels, archived left out', () => {
          const call = loopback.calls[0]!;
          expect(call.path).toEqual('/api/conversations.list');
          expect(call.form).toEqual({
            types: 'public_channel',
            exclude_archived: 'true',
            limit: '200',
          });
          expect(call.authorization).toEqual(`Bearer ${TOKEN}`);
        });
      });
    },
  );

  given('[case3] slack refuses for a scope', () => {
    const loopback = useBeforeAll(() =>
      genLoopback({
        answer: asJsonAnswer({
          status: 200,
          body: JSON.stringify({ ok: false, error: 'missing_scope' }),
        }),
      }),
    );
    afterAll(() => loopback.close());

    when('[t0] users.list is called', () => {
      const result = useThen('it answers', () =>
        genSdkSlack({ apiUrl: loopback.url, timeoutMs: 5_000 }).usersList({
          token: TOKEN,
          cursor: null,
        }),
      );

      then('it returns the refusal as an outcome, never a throw', () => {
        expect(result).toEqual({ kind: 'NOT_OK', error: 'missing_scope' });
      });
    });
  });

  given('[case4] slack rate limits', () => {
    const loopback = useBeforeAll(() =>
      genLoopback({
        answer: asJsonAnswer({
          status: 429,
          body: '',
          headers: { 'retry-after': '9' },
        }),
      }),
    );
    afterAll(() => loopback.close());

    when('[t0] conversations.list is called', () => {
      const result = useThen('it answers', () =>
        genSdkSlack({
          apiUrl: loopback.url,
          timeoutMs: 5_000,
        }).conversationsList({ token: TOKEN, cursor: null }),
      );

      then('it returns the wait', () => {
        expect(result).toEqual({ kind: 'LIMITED', retryAfterS: 9 });
      });
    });
  });
});
