import { ConstraintError, MalfunctionError } from 'helpful-errors';
import { getError, given, then, useThen, when } from 'test-fns';

import { genPhoneKeyrackFake } from '@src/.test/utils/genPhoneKeyrackFake';
import type {
  SdkSlack,
  SdkSlackHistoryMessage,
  SdkSlackOutcome,
} from '@src/access/sdks/sdkSlack';
import type { PhoneInboundText } from '@src/domain.objects/phone/PhoneInboundText';

import { genPhoneSlackReceiver } from './genPhoneSlackReceiver';
import { PHONE_SLACK_KEYS } from './PHONE_SLACK_KEYS';
import {
  asPhoneSlackNoticeOfHeard,
  PHONE_SLACK_NOTICE_OF_UNROUTED,
} from './setPhoneSlackNotice';

const REACH = 'phone://slack=sandpine';

// fakes of the real shapes, never live values
const TOKEN_BOT = 'fake-slack-bot-token-test';
const TOKEN_APP = 'xapp-fake-0000000000-test';

const DM = 'D0FAKEBERT1';
const CHANNEL = 'C0FAKERELS1';
const POST_OF_APP = '1764460800.000100';
const SEAT = 'phone://grove=reef/tree=lessons/clone=mechanic';
const HOME = { grove: 'reef', tree: 'lessons', clone: 'mechanic' };
const POST_TEXT = `pr #42 is ready\n— ${SEAT}`;

const asFrame = (input: {
  envelopeId: string;
  event: Record<string, unknown>;
}): string =>
  JSON.stringify({
    type: 'events_api',
    envelope_id: input.envelopeId,
    payload: { event: { type: 'message', ...input.event } },
  });

/**
 * .what = a receiver over a fake slack sdk and a fake socket the test drives frame by frame
 * .note = no i/o: the sdk, the socket, the keyrack, and the log are all fakes
 */
const genScene = async (input: {
  keys?: 'all' | 'no-app' | 'no-bot';
  connectionsOpen?: SdkSlackOutcome<{ url: string }>;
  history?: SdkSlackOutcome<{ messages: SdkSlackHistoryMessage[] }>;
  onText?: (input: {
    text: PhoneInboundText;
  }) => Promise<{ seat: string | null }>;
  isRouted?: boolean;
  postMessage?: SdkSlackOutcome<{ ts: string }>;
  openFault?: Error;
  closeAtOpen?: boolean;
}) => {
  const keys = input.keys ?? 'all';
  const keyrack = genPhoneKeyrackFake({
    keys: [
      ...(keys === 'no-bot'
        ? []
        : [
            {
              key: PHONE_SLACK_KEYS.token,
              reach: REACH,
              secret: TOKEN_BOT,
              vault: 'os.secure',
            },
          ]),
      ...(keys === 'no-app'
        ? []
        : [
            {
              key: PHONE_SLACK_KEYS.app,
              reach: REACH,
              secret: TOKEN_APP,
              vault: 'os.secure',
            },
          ]),
    ],
  });
  // .note = deliberate mutation: the fakes record each call, for the test to read
  const texts: PhoneInboundText[] = [];
  const logs: string[] = [];
  const acks: string[] = [];
  const historyCalls: Parameters<SdkSlack['conversationsHistory']>[0][] = [];
  const opens: Parameters<SdkSlack['connectionsOpen']>[0][] = [];
  const notices: Parameters<SdkSlack['postMessage']>[0][] = [];
  const socket = {
    isClosed: false,
    onFrame: null as null | ((frame: string) => void),
    onClose: null as null | (() => void),
  };
  const unused = async (): Promise<never> => {
    throw new Error('the receiver must not call this');
  };
  const sdk: SdkSlack = {
    authTest: unused,
    postMessage: async (call) => {
      notices.push(call);
      return input.postMessage ?? { kind: 'OK', ts: '1764460999.000999' };
    },
    usersList: unused,
    conversationsList: unused,
    connectionsOpen: async (call) => {
      opens.push(call);
      return (
        input.connectionsOpen ?? {
          kind: 'OK',
          url: 'wss://wss-primary.slack.com/link/?ticket=fake',
        }
      );
    },
    conversationsHistory: async (call) => {
      historyCalls.push(call);
      return (
        input.history ?? {
          kind: 'OK',
          messages: [
            {
              ts: POST_OF_APP,
              user: 'U0FAKEBOT01',
              botId: 'B0FAKE',
              text: POST_TEXT,
            },
          ],
        }
      );
    },
    openSocket: (open) => {
      if (input.openFault) throw input.openFault;
      socket.onFrame = open.onFrame;
      socket.onClose = open.onClose;
      // a socket refused at once may report its close before `openSocket` returns
      if (input.closeAtOpen) open.onClose();
      return {
        send: (frame) => {
          acks.push(frame);
        },
        close: () => {
          socket.isClosed = true;
        },
      };
    },
  };
  const started = async () =>
    genPhoneSlackReceiver(
      {
        reach: REACH,
        onText:
          input.onText ??
          (async ({ text }) => {
            texts.push(text);
            return { seat: (input.isRouted ?? true) ? SEAT : null };
          }),
      },
      {
        keyrackGet: keyrack.keyrackGet,
        shx: async () => ({ stdout: '', stderr: '' }),
        log: (line) => logs.push(line),
        sdk,
      },
    );
  // the frames queue behind each other; a macrotask turn lets each fake settle
  const flush = async () => {
    await new Promise<void>((settle) => setImmediate(settle));
  };
  const emit = async (frame: string) => {
    socket.onFrame?.(frame);
    await flush();
  };
  return {
    started,
    emit,
    texts,
    logs,
    acks,
    historyCalls,
    opens,
    notices,
    socket,
  };
};

describe('genPhoneSlackReceiver', () => {
  given('[case1] a dm thread reply', () => {
    when('[t0] the human replies in the thread of the seat text', () => {
      const scene = useThen('the receiver is open and hears it', async () => {
        const scene = await genScene({});
        const receiver = await scene.started();
        await scene.emit(
          asFrame({
            envelopeId: 'env-1',
            event: {
              channel: DM,
              channel_type: 'im',
              user: 'U0FAKEBERT1',
              text: 'nice &amp; how many &lt;surfers&gt;?',
              ts: '1764460900.000200',
              thread_ts: POST_OF_APP,
            },
          }),
        );
        return { ...scene, receiver };
      });

      then('the app token opens the socket', () => {
        expect(scene.opens).toEqual([{ token: TOKEN_APP }]);
      });

      then(
        'the text is handed up on the thread, unescaped, with its writer named for the router to admit',
        () => {
          expect(scene.texts).toHaveLength(1);
          expect(scene.texts[0]).toMatchObject({
            adapter: 'slack',
            reach: REACH,
            thread: { exid: POST_OF_APP },
            writer: { exid: 'U0FAKEBERT1' },
            what: 'nice & how many <surfers>?',
            exid: '1764460900.000200',
          });
        },
      );

      then('the thread first post is read, alone, by its ts', () => {
        expect(scene.historyCalls).toEqual([
          {
            token: TOKEN_BOT,
            channel: DM,
            latest: POST_OF_APP,
            inclusive: true,
            limit: 1,
          },
        ]);
      });

      then(
        'the text names its home, the seat the first post signs off as, for a relay',
        () => {
          expect(scene.texts[0]!.home).toEqual(HOME);
        },
      );

      then('no notice is posted: the human chose the thread himself', () => {
        expect(scene.notices).toEqual([]);
      });

      then('the envelope is acked', () => {
        expect(scene.acks).toEqual(['{"envelope_id":"env-1"}']);
      });
    });
  });

  given('[case2] a fresh dm line', () => {
    when('[t0] the dm has a prior post of the app', () => {
      const scene = useThen('it is read back from the line', async () => {
        const scene = await genScene({});
        await scene.started();
        await scene.emit(
          asFrame({
            envelopeId: 'env-2',
            event: {
              channel: DM,
              channel_type: 'im',
              user: 'U0FAKEBERT1',
              text: 'ship it',
              ts: '1764461000.000300',
            },
          }),
        );
        return scene;
      });

      then('the history is read before the line, with the bot token', () => {
        expect(scene.historyCalls).toEqual([
          {
            token: TOKEN_BOT,
            channel: DM,
            latest: '1764461000.000300',
            inclusive: false,
            limit: 20,
          },
        ]);
      });

      then('the thread is the ts of the last post of the app', () => {
        expect(scene.texts).toHaveLength(1);
        expect(scene.texts[0]!.thread.exid).toEqual(POST_OF_APP);
      });

      then(
        'the text names its home from that post sign-off, with no second read',
        () => {
          expect(scene.texts[0]!.home).toEqual(HOME);
          expect(scene.historyCalls).toHaveLength(1);
        },
      );

      then(
        'the human is told which seat heard it, in the thread of his line',
        () => {
          expect(scene.notices).toEqual([
            {
              token: TOKEN_BOT,
              channel: DM,
              text: asPhoneSlackNoticeOfHeard({ seat: SEAT }),
              threadTs: '1764461000.000300',
            },
          ]);
          // the human reads the seat by its slug and tree, never by its machine address
          expect(scene.notices[0]!.text).toEqual(
            'heard by mechanic, in tree lessons. to answer another seat, reply in the thread of its text.',
          );
          expect(scene.notices[0]!.text).not.toContain('phone://');
        },
      );
    });

    when('[t1] the history has a human line, then the app post', () => {
      const scene = useThen(
        'the first post of a bot is the thread',
        async () => {
          const scene = await genScene({
            history: {
              kind: 'OK',
              messages: [
                {
                  ts: '1764460950.000150',
                  user: 'U0FAKEBERT1',
                  botId: null,
                  text: null,
                },
                {
                  ts: POST_OF_APP,
                  user: 'U0FAKEBOT01',
                  botId: 'B0FAKE',
                  text: POST_TEXT,
                },
              ],
            },
          });
          await scene.started();
          await scene.emit(
            asFrame({
              envelopeId: 'env-3',
              event: {
                channel: DM,
                channel_type: 'im',
                user: 'U0FAKEBERT1',
                text: 'ok',
                ts: '1764461000.000300',
              },
            }),
          );
          return scene;
        },
      );

      then('the human line is passed over', () => {
        expect(scene.texts).toHaveLength(1);
        expect(scene.texts[0]!.thread.exid).toEqual(POST_OF_APP);
      });
    });

    when('[t2] the dm has no prior post of the app', () => {
      const scene = useThen('it is dropped, logged by ids', async () => {
        const scene = await genScene({
          history: {
            kind: 'OK',
            messages: [
              {
                ts: '1764460950.000150',
                user: 'U0FAKEBERT1',
                botId: null,
                text: null,
              },
            ],
          },
        });
        await scene.started();
        await scene.emit(
          asFrame({
            envelopeId: 'env-4',
            event: {
              channel: DM,
              channel_type: 'im',
              user: 'U0FAKEBERT1',
              text: 'a secret word',
              ts: '1764461000.000300',
            },
          }),
        );
        return scene;
      });

      then('no text is handed up', () => {
        expect(scene.texts).toEqual([]);
      });

      then('the drop is logged, and the body is not', () => {
        const log = scene.logs.join('\n');
        expect(log).toContain('inbound dropped: adapter=slack');
        expect(log).toContain(`channel=${DM}`);
        expect(log).not.toContain('a secret word');
      });

      then('the envelope is acked all the same', () => {
        expect(scene.acks).toEqual(['{"envelope_id":"env-4"}']);
      });

      then(
        'the human is told, in the thread of his line, with the bot token',
        () => {
          expect(scene.notices).toEqual([
            {
              token: TOKEN_BOT,
              channel: DM,
              text: PHONE_SLACK_NOTICE_OF_UNROUTED,
              threadTs: '1764461000.000300',
            },
          ]);
        },
      );
    });

    when('[t3] the history read is rate limited', () => {
      const result = useThen(
        'the receiver ends with the fault, the reply unacked',
        async () => {
          const scene = await genScene({
            history: { kind: 'LIMITED', retryAfterS: 3 },
          });
          const receiver = await scene.started();
          // the host attaches its handler at once; so does the test, before the line arrives
          const doneError = getError(receiver.done);
          await scene.emit(
            asFrame({
              envelopeId: 'env-5',
              event: {
                channel: DM,
                channel_type: 'im',
                user: 'U0FAKEBERT1',
                text: 'hi',
                ts: '1764461000.000300',
              },
            }),
          );
          const error = await doneError;
          return { error, scene };
        },
      );

      then('a MalfunctionError reaches the host, and the socket closes', () => {
        expect(result.error).toBeInstanceOf(MalfunctionError);
        expect((result.error as Error).message).toContain(
          'the dm history read failed',
        );
        expect(result.scene.socket.isClosed).toEqual(true);
      });

      then(
        'no text is handed up, and the envelope is never acked, so slack sends the reply again',
        () => {
          expect(result.scene.texts).toEqual([]);
          expect(result.scene.acks).toEqual([]);
        },
      );
    });

    when('[t4] slack refuses the history read', () => {
      const result = useThen(
        'the receiver ends with the fix, the reply unacked',
        async () => {
          const scene = await genScene({
            history: { kind: 'NOT_OK', error: 'missing_scope' },
          });
          const receiver = await scene.started();
          const doneError = getError(receiver.done);
          await scene.emit(
            asFrame({
              envelopeId: 'env-5b',
              event: {
                channel: DM,
                channel_type: 'im',
                user: 'U0FAKEBERT1',
                text: 'hi',
                ts: '1764461000.000400',
              },
            }),
          );
          const error = await doneError;
          return { error, scene };
        },
      );

      then('a ConstraintError names the scope to grant', () => {
        expect(result.error).toBeInstanceOf(ConstraintError);
        expect((result.error as ConstraintError).metadata?.hint).toContain(
          'im:history',
        );
      });

      then('the envelope is never acked', () => {
        expect(result.scene.acks).toEqual([]);
      });
    });

    when('[t5] the human replies in a dm thread no seat here sent', () => {
      const scene = useThen(
        'it is handed up, and no seat takes it',
        async () => {
          const scene = await genScene({ isRouted: false });
          await scene.started();
          await scene.emit(
            asFrame({
              envelopeId: 'env-5c',
              event: {
                channel: DM,
                channel_type: 'im',
                user: 'U0FAKEBERT1',
                text: 'thanks for the hello',
                ts: '1764461010.000310',
                thread_ts: '1764460700.000050',
              },
            }),
          );
          return scene;
        },
      );

      then('the human is told, in the thread of his line', () => {
        expect(scene.texts).toHaveLength(1);
        expect(scene.notices).toHaveLength(1);
        expect(scene.notices[0]).toMatchObject({
          channel: DM,
          threadTs: '1764461010.000310',
        });
      });

      then('the envelope is acked once', () => {
        expect(scene.acks).toEqual(['{"envelope_id":"env-5c"}']);
      });
    });

    when('[t6] slack does not take the notice', () => {
      const scene = useThen(
        'the miss is logged by ids, and the receiver lives',
        async () => {
          const scene = await genScene({
            isRouted: false,
            postMessage: { kind: 'NOT_OK', error: 'not_in_channel' },
          });
          const receiver = await scene.started();
          await scene.emit(
            asFrame({
              envelopeId: 'env-5d',
              event: {
                channel: DM,
                channel_type: 'im',
                user: 'U0FAKEBERT1',
                text: 'a private word',
                ts: '1764461020.000320',
                thread_ts: '1764460700.000050',
              },
            }),
          );
          return { ...scene, receiver };
        },
      );

      then('the miss is logged by ids, and the body is not', () => {
        const log = scene.logs.join('\n');
        expect(log).toContain('inbound notice not posted: adapter=slack');
        expect(log).toContain('kind=NOT_OK');
        expect(log).not.toContain('a private word');
      });

      then('the envelope is acked, and the socket stays open', () => {
        expect(scene.acks).toEqual(['{"envelope_id":"env-5d"}']);
        expect(scene.socket.isClosed).toEqual(false);
      });
    });
  });

  given('[case3] a channel', () => {
    // anyone who joins a public channel can write in the thread of a seat's post [i007]
    when(
      '[t0][i007] a member replies in the thread of the app post there',
      () => {
        const scene = useThen(
          'it is ignored: no seat hears a channel',
          async () => {
            const scene = await genScene({});
            await scene.started();
            await scene.emit(
              asFrame({
                envelopeId: 'env-6',
                event: {
                  channel: CHANNEL,
                  channel_type: 'channel',
                  user: 'U0FAKEMINA1',
                  text: 'on it',
                  ts: '1764461100.000400',
                  thread_ts: POST_OF_APP,
                },
              }),
            );
            return scene;
          },
        );

        then('no text is handed up, and no notice is posted', () => {
          expect(scene.texts).toEqual([]);
          expect(scene.notices).toEqual([]);
        });

        then('the envelope is acked', () => {
          expect(scene.acks).toEqual(['{"envelope_id":"env-6"}']);
        });
      },
    );

    when('[t1] a human posts a top-level line there', () => {
      const scene = useThen('it is ignored, silent', async () => {
        const scene = await genScene({});
        await scene.started();
        await scene.emit(
          asFrame({
            envelopeId: 'env-7',
            event: {
              channel: CHANNEL,
              channel_type: 'channel',
              user: 'U0FAKEMINA1',
              text: 'lunch?',
              ts: '1764461200.000500',
            },
          }),
        );
        return scene;
      });

      then(
        'no text is handed up, no history is read, and no drop is logged',
        () => {
          expect(scene.texts).toEqual([]);
          expect(scene.historyCalls).toEqual([]);
          expect(scene.logs.filter((line) => line.includes('dropped'))).toEqual(
            [],
          );
        },
      );

      then('the envelope is acked', () => {
        expect(scene.acks).toEqual(['{"envelope_id":"env-7"}']);
      });

      then('no notice is posted in the channel', () => {
        expect(scene.notices).toEqual([]);
      });
    });

    when('[t2] a human replies in a thread no seat began', () => {
      const scene = useThen('it is ignored, silent', async () => {
        const scene = await genScene({ isRouted: false });
        await scene.started();
        await scene.emit(
          asFrame({
            envelopeId: 'env-7b',
            event: {
              channel: CHANNEL,
              channel_type: 'channel',
              user: 'U0FAKEMINA1',
              text: 'see you at the break',
              ts: '1764461250.000550',
              thread_ts: '1764461240.000540',
            },
          }),
        );
        return scene;
      });

      then(
        'no notice is posted: channel talk among people stays silent',
        () => {
          expect(scene.texts).toEqual([]);
          expect(scene.notices).toEqual([]);
          expect(scene.acks).toEqual(['{"envelope_id":"env-7b"}']);
        },
      );
    });
  });

  given('[case4] events that are not a human text', () => {
    when('[t0] a bot post, an edit, and a join arrive', () => {
      const scene = useThen('each is skipped and acked', async () => {
        const scene = await genScene({});
        await scene.started();
        const base = {
          channel: DM,
          channel_type: 'im',
          user: 'U0FAKEBERT1',
          text: 'x',
          ts: '1764461300.000600',
          thread_ts: POST_OF_APP,
        };
        await scene.emit(
          asFrame({
            envelopeId: 'env-8',
            event: { ...base, bot_id: 'B0FAKE' },
          }),
        );
        await scene.emit(
          asFrame({
            envelopeId: 'env-9',
            event: { ...base, subtype: 'message_changed' },
          }),
        );
        await scene.emit(
          asFrame({
            envelopeId: 'env-10',
            event: { ...base, subtype: 'channel_join' },
          }),
        );
        return scene;
      });

      then('no text is handed up', () => {
        expect(scene.texts).toEqual([]);
      });

      then('each envelope is acked once, in order', () => {
        expect(scene.acks).toEqual([
          '{"envelope_id":"env-8"}',
          '{"envelope_id":"env-9"}',
          '{"envelope_id":"env-10"}',
        ]);
      });
    });
  });

  given('[case5] a frame that carries no envelope', () => {
    when('[t0] a hello arrives', () => {
      const scene = useThen('it is read, and no ack is sent', async () => {
        const scene = await genScene({});
        await scene.started();
        await scene.emit('{"type":"hello"}');
        return scene;
      });

      then('no ack, and no text', () => {
        expect(scene.acks).toEqual([]);
        expect(scene.texts).toEqual([]);
      });
    });
  });

  given('[case6] the socket ends', () => {
    when('[t0] slack asks the socket to close', () => {
      const scene = useThen('the socket closes and done ends', async () => {
        const scene = await genScene({});
        const receiver = await scene.started();
        await scene.emit('{"type":"disconnect","reason":"refresh"}');
        await receiver.done;
        return scene;
      });

      then('the socket is closed', () => {
        expect(scene.socket.isClosed).toEqual(true);
      });
    });

    when('[t1] the socket drops of its own accord', () => {
      const scene = useThen('done ends', async () => {
        const scene = await genScene({});
        const receiver = await scene.started();
        scene.socket.onClose?.();
        await receiver.done;
        return scene;
      });

      then('done has settled, and the socket is closed', () => {
        expect(scene.socket.isClosed).toEqual(true);
      });
    });

    when('[t2] the host stops it', () => {
      const scene = useThen('stop settles done', async () => {
        const scene = await genScene({});
        const receiver = await scene.started();
        await receiver.stop();
        await receiver.stop();
        await receiver.done;
        return scene;
      });

      then('the socket is closed, and a second stop is harmless', () => {
        expect(scene.socket.isClosed).toEqual(true);
      });
    });
  });

  given('[case7] texts that arrive at once', () => {
    when('[t0] two arrive before the first is handed up', () => {
      const result = useThen(
        'they are handed up one at a time, in order',
        async () => {
          const order: string[] = [];
          const scene = await genScene({
            onText: async ({ text }) => {
              order.push(`start ${text.exid}`);
              await new Promise<void>((settle) => setTimeout(settle, 20));
              order.push(`end ${text.exid}`);
              return { seat: SEAT };
            },
          });
          await scene.started();
          const base = {
            channel: DM,
            channel_type: 'im',
            user: 'U0FAKEBERT1',
            text: 'hi',
            thread_ts: POST_OF_APP,
          };
          await scene.emit(
            asFrame({
              envelopeId: 'e-a',
              event: { ...base, ts: '1764461400.000001' },
            }),
          );
          await scene.emit(
            asFrame({
              envelopeId: 'e-b',
              event: { ...base, ts: '1764461400.000002' },
            }),
          );
          await new Promise<void>((settle) => setTimeout(settle, 80));
          return { order, scene };
        },
      );

      then('the second starts after the first ends', () => {
        expect(result.order).toEqual([
          'start 1764461400.000001',
          'end 1764461400.000001',
          'start 1764461400.000002',
          'end 1764461400.000002',
        ]);
      });

      then('each is acked once it has landed, in order', () => {
        expect(result.scene.acks).toEqual([
          '{"envelope_id":"e-a"}',
          '{"envelope_id":"e-b"}',
        ]);
      });
    });

    when('[t1] the hand up throws', () => {
      const result = useThen(
        'done rejects with it, and the socket closes',
        async () => {
          const scene = await genScene({
            onText: async () => {
              throw new ConstraintError('the router refused');
            },
          });
          const receiver = await scene.started();
          // the host attaches its handler at once; so does the test, before the text arrives
          const pending = getError(receiver.done);
          await scene.emit(
            asFrame({
              envelopeId: 'e-c',
              event: {
                channel: DM,
                channel_type: 'im',
                user: 'U0FAKEBERT1',
                text: 'hi',
                ts: '1764461500.000001',
                thread_ts: POST_OF_APP,
              },
            }),
          );
          const error = await pending;
          return { error, scene };
        },
      );

      then('the error reaches the host', () => {
        expect((result.error as Error).message).toContain('the router refused');
        expect(result.scene.socket.isClosed).toEqual(true);
      });

      then(
        'its envelope is never acked, so slack sends the reply again',
        () => {
          expect(result.scene.acks).toEqual([]);
        },
      );
    });
  });

  given('[case8] keys or the socket open fail', () => {
    when('[t0] the app token is absent', () => {
      const result = useThen('it refuses with the gen line', async () => {
        const scene = await genScene({ keys: 'no-app' });
        return { error: await getError(scene.started()) };
      });

      then('a ConstraintError whose hint is the phone.auth gen line', () => {
        expect((result.error as Error).message).toBeTruthy();
        expect((result.error as ConstraintError).message).toContain(
          `no slack app token for ${REACH}`,
        );
        expect((result.error as ConstraintError).metadata?.hint).toEqual(
          `a human runs: rhx phone.auth gen --reach ${REACH} --vault <vault>`,
        );
      });
    });

    when('[t1] the bot token is absent', () => {
      const result = useThen('it refuses with the gen line', async () => {
        const scene = await genScene({ keys: 'no-bot' });
        return { error: await getError(scene.started()) };
      });

      then('a ConstraintError whose hint is the phone.auth gen line', () => {
        expect((result.error as Error).message).toBeTruthy();
        expect((result.error as ConstraintError).metadata?.hint).toContain(
          'rhx phone.auth gen',
        );
      });
    });

    when('[t2] slack rejects the app token', () => {
      const result = useThen('it refuses by a named error', async () => {
        const scene = await genScene({
          connectionsOpen: { kind: 'NOT_OK', error: 'invalid_auth' },
        });
        return { error: await getError(scene.started()) };
      });

      then('a ConstraintError, and no secret is in its message', () => {
        expect((result.error as Error).message).toBeTruthy();
        expect((result.error as Error).message).not.toContain(TOKEN_APP);
        expect((result.error as Error).message).toContain('invalid_auth');
      });
    });

    when('[t3] the socket refuses for want of a global WebSocket', () => {
      const result = useThen(
        'the receiver lets the refusal through',
        async () => {
          const scene = await genScene({
            openFault: new ConstraintError(
              'slack socket mode needs a global WebSocket, which this node lacks',
              { hint: 'run the grove daemon on node 22 or newer' },
            ),
          });
          return { error: await getError(scene.started()) };
        },
      );

      then('a ConstraintError that names node 22', () => {
        expect((result.error as Error).message).toBeTruthy();
        expect((result.error as ConstraintError).metadata?.hint).toContain(
          'node 22',
        );
      });
    });

    when('[t4] the socket closes inside the open call itself', () => {
      const result = useThen('the receiver ends, clean', async () => {
        const scene = await genScene({ closeAtOpen: true });
        const receiver = await scene.started();
        await receiver.done;
        return { scene };
      });

      then('done settles with no error, and the socket is closed', () => {
        expect(result.scene.socket.isClosed).toEqual(true);
      });
    });
  });
});
