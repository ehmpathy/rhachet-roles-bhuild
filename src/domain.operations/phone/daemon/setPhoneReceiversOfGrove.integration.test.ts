import { MalfunctionError } from 'helpful-errors';
import { join } from 'path';
import { genTempDir, getError, given, then, useThen, when } from 'test-fns';

import { genPhoneContextOfAdaptersUnused } from '@src/.test/utils/genPhoneContextOfAdaptersUnused';
import { genPhoneKeyrackFake } from '@src/.test/utils/genPhoneKeyrackFake';
import { genSdkSlackLookupUnused } from '@src/.test/utils/genSdkSlackLookupUnused';
import { genSdkSlackReplyUnused } from '@src/.test/utils/genSdkSlackReplyUnused';
import { getAllPhoneMailboxEntries } from '@src/.test/utils/getAllPhoneMailboxEntries';
import { daoPhoneContacts } from '@src/access/daos/daoPhoneContacts';
import { daoPhoneDaemonReceivers } from '@src/access/daos/daoPhoneDaemonReceivers';
import { daoPhoneDaemonRegistry } from '@src/access/daos/daoPhoneDaemonRegistry';
import { daoPhoneMailbox } from '@src/access/daos/daoPhoneMailbox';
import { PhoneAddressOfAdapter } from '@src/domain.objects/phone/PhoneAddressOfAdapter';
import { PhoneInboundText } from '@src/domain.objects/phone/PhoneInboundText';
import { PhoneTextRecord } from '@src/domain.objects/phone/PhoneTextRecord';

import type { PhoneAdapter } from '../adapters/PhoneAdapter';
import { genPhoneAdapterSlack } from '../adapters/slack/genPhoneAdapterSlack';
import { PHONE_SLACK_KEYS } from '../adapters/slack/PHONE_SLACK_KEYS';
import { delPhoneReceiversOfGrove } from './delPhoneReceiversOfGrove';
import { genPhoneReceiversLive } from './genPhoneReceiversLive';
import type { PhoneDaemonContext } from './PhoneDaemonContext';
import { setPhoneReceiversOfGrove } from './setPhoneReceiversOfGrove';

const TREE = 'svc-lessons.beav.feat-book-a-lesson';
const SEAT = `phone://grove=bert-laptop/tree=${TREE}/clone=mechanic`;
const REACH = 'phone://reef=sandpine';
const RECEIVER = { adapter: 'reef', reach: REACH };
const THREAD = 'reef-thread-0001';
const BERT = `${REACH}/member=bert`;
// a fake of the real shape, never a live value
const BERT_ID = 'U0FAKE0001';

/**
 * .what = a test adapter whose receiver the test drives: it counts each start and stop, hands up
 *         a text on demand, ends on demand, and throws at start while told to
 * .note = `reef` is a fake app; only its receiver is real code paths in the host
 */
const genAdapterReef = () => {
  const probe = {
    starts: 0,
    stops: 0,
    isStartFaulty: false,
    isStartDefect: false,
    onText: null as
      | null
      | ((input: {
          text: PhoneInboundText;
        }) => Promise<{ seat: string | null }>),
    end: null as null | (() => void),
    fail: null as null | ((error: unknown) => void),
  };
  const slack = genPhoneAdapterSlack({
    sdk: {
      authTest: async () => {
        throw new MalfunctionError('the receiver host must not call slack');
      },
      postMessage: async () => {
        throw new MalfunctionError('the receiver host must not call slack');
      },
      ...genSdkSlackReplyUnused(),
      ...genSdkSlackLookupUnused(),
    },
  });
  const adapter: PhoneAdapter = {
    ...slack,
    name: 'reef',
    // a reef address is its own canonical, and its contact's id is the one `target` key
    asAddress: ({ raw, root }) =>
      new PhoneAddressOfAdapter({ adapter: 'reef', root, canonical: raw }),
    contact: {
      ...slack.contact!,
      keys: ({ address }) => [
        {
          key: PHONE_SLACK_KEYS.member,
          role: 'target',
          reach: address.canonical,
          label: 'the reef member id',
        },
      ],
    },
    receive: async (input) => {
      if (probe.isStartFaulty)
        throw new MalfunctionError('reef socket refused');
      if (probe.isStartDefect)
        throw new TypeError('reef receiver read a field of undefined');
      probe.starts += 1;
      probe.onText = input.onText;
      const done = new Promise<void>((settle, reject) => {
        probe.end = settle;
        probe.fail = reject;
      });
      return {
        stop: async () => {
          probe.stops += 1;
          probe.end?.();
        },
        done,
      };
    },
  };
  return { adapter, probe };
};

const genScene = async (input: { slug: string; roll?: 'say' | 'replies' }) => {
  const root = genTempDir({ slug: input.slug });
  const daemonDir = join(root, 'phone.daemon');
  const treeDir = join(root, TREE);
  const out = new PhoneTextRecord({
    uuid: '5d1c2e7a-8b40-4f19-a3c6-9e0b7d2f4a11',
    way: 'out',
    group: null,
    re: null,
    from: SEAT,
    to: BERT,
    what: 'the lesson reminders went out',
    status: 'DELIVERED',
    reason: null,
    exid: THREAD,
  });
  await daoPhoneMailbox.gen({ treeDir, clone: 'mechanic', record: out });
  // a tree that texted a while ago sits on the replies roll alone: it dropped off the say roll
  if ((input.roll ?? 'say') === 'say')
    await daoPhoneDaemonRegistry.findsert({ daemonDir, treeDir });
  if (input.roll === 'replies')
    await daoPhoneDaemonRegistry.findsertOfReplies({ daemonDir, treeDir });
  await daoPhoneDaemonReceivers.findsert({ daemonDir, receiver: RECEIVER });
  const logs: string[] = [];
  // the host routes by file alone: a clone say or a grove call from it is a defect
  const context: PhoneDaemonContext = {
    ...genPhoneContextOfAdaptersUnused(),
    gitRoot: root,
    forestDir: join(root, '.git.forest'),
    groveSelf: 'bert-laptop',
    sdkGrove: {
      call: async () => {
        throw new MalfunctionError('the receiver host must not call a grove');
      },
    },
    sdkClone: {
      getAllClones: async () => {
        throw new MalfunctionError('the receiver host must not list clones');
      },
      say: async () => {
        throw new MalfunctionError('the receiver host must not say');
      },
    },
    log: (line) => {
      logs.push(line);
    },
  };
  return { daemonDir, treeDir, logs, context };
};

describe('setPhoneReceiversOfGrove', () => {
  given('[case1] a registered receiver of an adapter that listens', () => {
    when(
      '[t0] the host passes, a reply comes in, the receiver ends, and passes go on',
      () => {
        const result = useThen(
          'it is started, routed, rested, and restarted',
          async () => {
            const scene = await genScene({ slug: 'phone-receivers-case1' });
            const { adapter, probe } = genAdapterReef();
            const live = genPhoneReceiversLive();

            // bert is granted to the seat, his member id in the keyrack, so his reply is admitted
            await daoPhoneContacts.set({
              treeDir: scene.treeDir,
              clone: 'mechanic',
              addresses: [BERT],
            });
            const keyrack = genPhoneKeyrackFake({
              keys: [
                {
                  key: PHONE_SLACK_KEYS.member,
                  reach: BERT,
                  secret: BERT_ID,
                  vault: 'os.secure',
                },
              ],
            });
            const context: PhoneDaemonContext = {
              ...scene.context,
              adapters: { ...scene.context.adapters, reef: adapter },
              keyrackGet: keyrack.keyrackGet,
            };
            const pass = (nowMs: number) =>
              setPhoneReceiversOfGrove(
                {
                  daemonDir: scene.daemonDir,
                  adapters: { reef: adapter },
                  live,
                  nowMs,
                },
                context,
              );

            // the first pass starts it; a second pass starts no twin
            const first = await pass(0);
            await pass(100);
            const startsAfterTwo = probe.starts;
            const statusOnStart = await daoPhoneDaemonReceivers.getOneStatus({
              daemonDir: scene.daemonDir,
              receiver: RECEIVER,
            });

            // the far end answers the seat's thread
            const landed = await probe.onText!({
              text: new PhoneInboundText({
                adapter: 'reef',
                reach: REACH,
                thread: { exid: THREAD },
                home: null,
                writer: { exid: BERT_ID },
                what: 'nice, how many surfers?',
                exid: 'reef-reply-0002',
              }),
            });
            const entries = await getAllPhoneMailboxEntries({
              treeDir: scene.treeDir,
              clone: 'mechanic',
            });

            // the receiver drops of its own accord; it rests 3 s, then starts again
            probe.end!();
            await new Promise((settle) => setImmediate(settle));
            await pass(1_000);
            const statusOnEnd = await daoPhoneDaemonReceivers.getOneStatus({
              daemonDir: scene.daemonDir,
              receiver: RECEIVER,
            });
            await pass(2_000);
            const startsInRest = probe.starts;
            await pass(4_500);
            const startsAfterRest = probe.starts;

            await delPhoneReceiversOfGrove({ live });
            return {
              first,
              startsAfterTwo,
              statusOnStart,
              statusOnEnd,
              landed,
              entries,
              startsInRest,
              startsAfterRest,
              probe,
              logs: scene.logs,
            };
          },
        );

        then('it is started once, and keeps the daemon up', () => {
          expect(result.startsAfterTwo).toEqual(1);
          expect(result.first.isAnyRegistered).toEqual(true);
        });

        then(
          'a reply it hands up lands in the seat whose thread it answers',
          () => {
            const ins = result.entries.filter(
              (entry) => entry.record.way === 'in',
            );
            expect(ins).toHaveLength(1);
            expect(ins[0]!.record).toMatchObject({
              status: 'QUEUED',
              to: SEAT,
              exid: 'reef-reply-0002',
            });
          },
        );

        then(
          'the receiver is told the address of the seat that took it',
          () => {
            expect(result.landed).toEqual({ seat: SEAT });
          },
        );

        then('an end rests it by backoff, then it starts again', () => {
          expect(result.startsInRest).toEqual(1);
          expect(result.startsAfterRest).toEqual(2);
          expect(result.logs.join('\n')).toContain(
            'receiver ended; rests 1 fault(s)',
          );
        });

        then('the status it writes for `get` reads LIVE, then at rest', () => {
          expect(result.statusOnStart).toEqual({
            status: 'LIVE',
            why: null,
            fix: null,
          });
          expect(result.statusOnEnd).toEqual({
            status: 'RESTING',
            why: 'the socket closed; it opens again soon',
            fix: null,
          });
        });
      },
    );
  });

  given('[case2] a receiver whose start throws', () => {
    when('[t0] the host passes in its rest, then after it', () => {
      const result = useThen('it rests, then tries again', async () => {
        const scene = await genScene({ slug: 'phone-receivers-case2' });
        const { adapter, probe } = genAdapterReef();
        const live = genPhoneReceiversLive();
        const pass = (nowMs: number) =>
          setPhoneReceiversOfGrove(
            {
              daemonDir: scene.daemonDir,
              adapters: { reef: adapter },
              live,
              nowMs,
            },
            scene.context,
          );
        probe.isStartFaulty = true;
        await pass(0);
        probe.isStartFaulty = false;
        await pass(1_000);
        const startsInRest = probe.starts;
        await pass(3_500);
        const startsAfterRest = probe.starts;
        await delPhoneReceiversOfGrove({ live });
        return { startsInRest, startsAfterRest, logs: scene.logs };
      });

      then('the fault is logged with its cause, never swallowed', () => {
        expect(result.logs.join('\n')).toContain(
          'receiver start fault; rests 1 fault(s)',
        );
        expect(result.logs.join('\n')).toContain('reef socket refused');
      });

      then('no start is tried in its rest; one is tried after', () => {
        expect(result.startsInRest).toEqual(0);
        expect(result.startsAfterRest).toEqual(1);
      });
    });
  });

  given(
    '[case3] a live receiver whose registration is removed, as `auth del` removes it',
    () => {
      when('[t0] the host passes again', () => {
        const result = useThen('it is stopped', async () => {
          const scene = await genScene({ slug: 'phone-receivers-case3' });
          const { adapter, probe } = genAdapterReef();
          const live = genPhoneReceiversLive();
          const pass = (nowMs: number) =>
            setPhoneReceiversOfGrove(
              {
                daemonDir: scene.daemonDir,
                adapters: { reef: adapter },
                live,
                nowMs,
              },
              scene.context,
            );
          await pass(0);
          await daoPhoneDaemonReceivers.del({
            daemonDir: scene.daemonDir,
            receiver: RECEIVER,
          });
          const after = await pass(100);
          return { after, probe };
        });

        then('the receiver is stopped, and keeps the daemon up no more', () => {
          expect(result.probe.stops).toEqual(1);
          expect(result.after.isAnyRegistered).toEqual(false);
        });
      });
    },
  );

  given(
    '[case4] a registered slack receiver, for an org with only the bot token',
    () => {
      when('[t0] the host passes', () => {
        const result = useThen(
          'the receiver rests, and says the fix',
          async () => {
            const scene = await genScene({ slug: 'phone-receivers-case4' });
            await daoPhoneDaemonReceivers.findsert({
              daemonDir: scene.daemonDir,
              receiver: { adapter: 'slack', reach: 'phone://slack=sandpine' },
            });
            await daoPhoneDaemonReceivers.del({
              daemonDir: scene.daemonDir,
              receiver: RECEIVER,
            });
            // the keyrack has the bot token alone; the app token is absent
            const keyrack = genPhoneKeyrackFake({
              keys: [
                {
                  key: PHONE_SLACK_KEYS.token,
                  reach: 'phone://slack=sandpine',
                  secret: 'fake-slack-bot-token-test',
                  vault: 'os.secure',
                },
              ],
            });
            const live = genPhoneReceiversLive();
            const pass = await setPhoneReceiversOfGrove(
              {
                daemonDir: scene.daemonDir,
                adapters: genPhoneContextOfAdaptersUnused().adapters,
                live,
                nowMs: 0,
              },
              { ...scene.context, keyrackGet: keyrack.keyrackGet },
            );
            const status = await daoPhoneDaemonReceivers.getOneStatus({
              daemonDir: scene.daemonDir,
              receiver: { adapter: 'slack', reach: 'phone://slack=sandpine' },
            });
            return { pass, live, status, logs: scene.logs };
          },
        );

        then(
          'the status it writes for `get` names why replies go unheard, and the fix',
          () => {
            expect(result.status).toMatchObject({
              status: 'RESTING',
              why: 'no slack app token for phone://slack=sandpine',
            });
            expect(result.status?.fix).toContain('rhx phone.auth gen');
          },
        );

        then('slack listens, so it keeps the daemon up', () => {
          expect(result.pass.isAnyRegistered).toEqual(true);
        });

        then('the receiver is not live, and rests by backoff', () => {
          expect(Object.keys(result.live.byKey)).toEqual([]);
          expect(
            result.live.rests['slack phone://slack=sandpine']?.faults,
          ).toEqual(1);
        });

        then('the log names the app token and the phone.auth gen line', () => {
          const log = result.logs.join('\n');
          expect(log).toContain('receiver start fault; rests');
          expect(log).toContain(
            'no slack app token for phone://slack=sandpine',
          );
        });
      });
    },
  );

  given('[case5] a receiver with a defect, not a fault', () => {
    when('[t0] its start throws a TypeError', () => {
      const result = useThen('the pass fails loud', async () => {
        const scene = await genScene({ slug: 'phone-receivers-case5' });
        const { adapter, probe } = genAdapterReef();
        probe.isStartDefect = true;
        const error = await getError(
          setPhoneReceiversOfGrove(
            {
              daemonDir: scene.daemonDir,
              adapters: { reef: adapter },
              live: genPhoneReceiversLive(),
              nowMs: 0,
            },
            scene.context,
          ),
        );
        return { error, logs: scene.logs };
      });

      then('the defect is thrown, never rested by backoff', () => {
        expect(result.error).toBeInstanceOf(TypeError);
        expect(result.logs.join('\n')).not.toContain('receiver start fault');
      });
    });

    when('[t1] a live receiver ends on a TypeError', () => {
      const result = useThen('the next pass fails loud', async () => {
        const scene = await genScene({ slug: 'phone-receivers-case5-t1' });
        const { adapter, probe } = genAdapterReef();
        const live = genPhoneReceiversLive();
        const pass = (nowMs: number) =>
          setPhoneReceiversOfGrove(
            {
              daemonDir: scene.daemonDir,
              adapters: { reef: adapter },
              live,
              nowMs,
            },
            scene.context,
          );
        await pass(0);
        probe.fail!(new TypeError('reef receiver lost its socket field'));
        await new Promise((settle) => setImmediate(settle));
        const error = await getError(pass(1_000));
        return { error, logs: scene.logs };
      });

      then('the defect is logged with its stack, then thrown', () => {
        expect(result.error).toBeInstanceOf(TypeError);
        expect(result.logs.join('\n')).toContain(
          'TypeError: reef receiver lost its socket field',
        );
        expect(result.logs.join('\n')).not.toContain('receiver ended; rests');
      });
    });
  });

  given(
    '[case6] a tree that texted bert, then went quiet and dropped off the say roll',
    () => {
      // bert answers late; deadTrees counts trees, deleted since they texted, that also sit on the roll
      const runReplyLate = async (input: {
        slug: string;
        deadTrees: number;
      }) => {
        const scene = await genScene({ slug: input.slug, roll: 'replies' });
        for (const at of Array.from({ length: input.deadTrees }, (_, i) => i))
          await daoPhoneDaemonRegistry.findsertOfReplies({
            daemonDir: scene.daemonDir,
            treeDir: join(scene.daemonDir, '..', `gone-${at}`),
          });
        const { adapter, probe } = genAdapterReef();
        const live = genPhoneReceiversLive();
        await daoPhoneContacts.set({
          treeDir: scene.treeDir,
          clone: 'mechanic',
          addresses: [BERT],
        });
        const keyrack = genPhoneKeyrackFake({
          keys: [
            {
              key: PHONE_SLACK_KEYS.member,
              reach: BERT,
              secret: BERT_ID,
              vault: 'os.secure',
            },
          ],
        });
        const context: PhoneDaemonContext = {
          ...scene.context,
          adapters: { ...scene.context.adapters, reef: adapter },
          keyrackGet: keyrack.keyrackGet,
        };
        await setPhoneReceiversOfGrove(
          {
            daemonDir: scene.daemonDir,
            adapters: { reef: adapter },
            live,
            nowMs: 0,
          },
          context,
        );
        const sayRollBefore = await daoPhoneDaemonRegistry.getAll({
          daemonDir: scene.daemonDir,
        });
        const landed = await probe.onText!({
          text: new PhoneInboundText({
            adapter: 'reef',
            reach: REACH,
            thread: { exid: THREAD },
            home: null,
            writer: { exid: BERT_ID },
            what: 'six surfers, two boards',
            exid: 'reef-reply-0601',
          }),
        });
        const sayRollAfter = await daoPhoneDaemonRegistry.getAll({
          daemonDir: scene.daemonDir,
        });
        const entries = await getAllPhoneMailboxEntries({
          treeDir: scene.treeDir,
          clone: 'mechanic',
        });
        await delPhoneReceiversOfGrove({ live });
        return { scene, sayRollBefore, landed, sayRollAfter, entries };
      };

      when('[t0] bert answers an hour later', () => {
        const result = useThen('the reply still finds its seat', async () =>
          runReplyLate({ slug: 'phone-receivers-case6', deadTrees: 0 }),
        );

        then('the tree was off the say roll when the reply came', () => {
          expect(result.sayRollBefore).toEqual([]);
        });

        then('the reply lands in the seat that sent the thread', () => {
          expect(result.landed).toEqual({ seat: SEAT });
          expect(
            result.entries.filter((entry) => entry.record.way === 'in'),
          ).toHaveLength(1);
        });

        then('the tree is back on the say roll, so the daemon says it', () => {
          expect(result.sayRollAfter).toEqual([result.scene.treeDir]);
        });
      });

      when(
        '[t1] fifty trees deleted since they texted also sit on the replies roll',
        () => {
          const result = useThen('the reply still finds its seat', async () =>
            runReplyLate({ slug: 'phone-receivers-case6-t1', deadTrees: 50 }),
          );

          then('each dead dir reads as no mailbox, with no throw', () => {
            expect(result.landed).toEqual({ seat: SEAT });
            expect(
              result.entries.filter((entry) => entry.record.way === 'in'),
            ).toHaveLength(1);
          });

          then(
            'no log line names a dead tree, so the log does not flood',
            () => {
              expect(
                result.scene.logs.filter((line) => line.includes('gone-')),
              ).toEqual([]);
            },
          );

          then('only the live tree returns to the say roll', () => {
            expect(result.sayRollAfter).toEqual([result.scene.treeDir]);
          });
        },
      );
    },
  );
});
