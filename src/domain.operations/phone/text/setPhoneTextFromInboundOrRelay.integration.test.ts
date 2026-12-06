import { MalfunctionError } from 'helpful-errors';
import { join } from 'path';
import { genTempDir, getError, given, then, useThen, when } from 'test-fns';

import { genPhoneContextOfAdaptersUnused } from '@src/.test/utils/genPhoneContextOfAdaptersUnused';
import { genPhoneKeyrackFake } from '@src/.test/utils/genPhoneKeyrackFake';
import { getAllPhoneMailboxEntries } from '@src/.test/utils/getAllPhoneMailboxEntries';
import { daoPhoneContacts } from '@src/access/daos/daoPhoneContacts';
import { daoPhoneMailbox } from '@src/access/daos/daoPhoneMailbox';
import { PhoneInboundText } from '@src/domain.objects/phone/PhoneInboundText';
import { PhoneTextRecord } from '@src/domain.objects/phone/PhoneTextRecord';

import { PHONE_SLACK_KEYS } from '../adapters/slack/PHONE_SLACK_KEYS';
import { setPhoneTextFromInboundOrRelay } from './setPhoneTextFromInboundOrRelay';

const TREE = 'svc-lessons.beav.feat-book-a-lesson';
const GROVE_SELF = 'bert-laptop';
const GROVE_PEER = 'tidepool';
const SEAT = `phone://grove=${GROVE_SELF}/tree=${TREE}/clone=mechanic`;
const SEAT_PEER = `phone://grove=${GROVE_PEER}/tree=${TREE}/clone=mechanic`;
const BERT = 'phone://slack=sandpine/member=bert';
const THREAD = '1764460800.000100';
// a fake of the real shape, never a live value
const BERT_ID = 'U0FAKE0001';

/**
 * .what = a tree on this grove whose mechanic texted bert, and a grove connection the test drives
 * .note = the grove connection records each call and answers as the case says
 */
const genScene = async (input: {
  slug: string;
  answer: () => Promise<Record<string, unknown>>;
}) => {
  const root = genTempDir({ slug: input.slug });
  const treeDir = join(root, TREE);
  await daoPhoneMailbox.gen({
    treeDir,
    clone: 'mechanic',
    record: new PhoneTextRecord({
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
    }),
  });
  await daoPhoneContacts.set({ treeDir, clone: 'mechanic', addresses: [BERT] });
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
  const calls: Array<{
    grove: string;
    tree: string;
    verb: string;
    payload: object;
  }> = [];
  const logs: string[] = [];
  const context = {
    ...genPhoneContextOfAdaptersUnused(),
    keyrackGet: keyrack.keyrackGet,
    groveSelf: GROVE_SELF,
    sdkGrove: {
      call: async (call: {
        grove: string;
        tree: string;
        verb: string;
        payload: object;
      }) => {
        calls.push(call);
        return input.answer();
      },
    },
    log: (line: string) => {
      logs.push(line);
    },
  };
  return { treeDir, context, calls, logs };
};

const asReply = (input: { home: string | null }) =>
  new PhoneInboundText({
    adapter: 'slack',
    reach: 'phone://slack=sandpine',
    thread: { exid: THREAD },
    home: input.home
      ? { grove: input.home, tree: TREE, clone: 'mechanic' }
      : null,
    writer: { exid: BERT_ID },
    what: 'nice, how many surfers?',
    exid: '1764460900.000200',
  });

const genAnswerUnused = async (): Promise<never> => {
  throw new MalfunctionError('a text whose home is here must not call a grove');
};

describe('setPhoneTextFromInboundOrRelay', () => {
  given('[case1] a reply whose thread names a seat on this grove', () => {
    when('[t0] it is routed', () => {
      const result = useThen('it lands in that seat, here', async () => {
        const scene = await genScene({
          slug: 'phone-relay-case1',
          answer: genAnswerUnused,
        });
        const outcome = await setPhoneTextFromInboundOrRelay(
          { treeDirs: [scene.treeDir], text: asReply({ home: GROVE_SELF }) },
          scene.context,
        );
        const entries = await getAllPhoneMailboxEntries({
          treeDir: scene.treeDir,
          clone: 'mechanic',
        });
        return { outcome, entries, scene };
      });

      then('it is routed here, with no grove call', () => {
        expect(result.outcome.outcome).toEqual('ROUTED');
        expect(result.scene.calls).toEqual([]);
      });

      then('the seat has the reply as an in text', () => {
        const ins = result.entries.filter((e) => e.record.way === 'in');
        expect(ins).toHaveLength(1);
        expect(ins[0]!.record.what).toEqual('nice, how many surfers?');
      });
    });
  });

  given('[case2] a reply whose thread names no seat', () => {
    when('[t0] it is routed', () => {
      then('it routes here, as it always did, with no grove call', async () => {
        const scene = await genScene({
          slug: 'phone-relay-case2',
          answer: genAnswerUnused,
        });
        const outcome = await setPhoneTextFromInboundOrRelay(
          { treeDirs: [scene.treeDir], text: asReply({ home: null }) },
          scene.context,
        );
        expect(outcome.outcome).toEqual('ROUTED');
        expect(scene.calls).toEqual([]);
      });
    });
  });

  given('[case3] a reply whose thread names a seat on a peer grove', () => {
    when('[t0] the peer grove routes it', () => {
      const result = useThen('it is relayed there', async () => {
        const scene = await genScene({
          slug: 'phone-relay-case3',
          answer: async () => ({ outcome: 'ROUTED', seat: SEAT_PEER }),
        });
        const reply = asReply({ home: GROVE_PEER });
        const outcome = await setPhoneTextFromInboundOrRelay(
          { treeDirs: [scene.treeDir], text: reply },
          scene.context,
        );
        const entries = await getAllPhoneMailboxEntries({
          treeDir: scene.treeDir,
          clone: 'mechanic',
        });
        return { outcome, entries, scene, reply };
      });

      then('the outcome names the peer grove and the seat it landed in', () => {
        expect(result.outcome).toEqual({
          outcome: 'RELAYED',
          grove: GROVE_PEER,
          seat: SEAT_PEER,
        });
      });

      then('one inbound put is sent to the peer grove, the text whole', () => {
        expect(result.scene.calls).toEqual([
          {
            grove: GROVE_PEER,
            tree: TREE,
            verb: 'put',
            payload: { kind: 'inbound', grove: GROVE_PEER, text: result.reply },
          },
        ]);
      });

      then('no seat on this grove gets the reply', () => {
        const ins = result.entries.filter((e) => e.record.way === 'in');
        expect(ins).toEqual([]);
      });

      then('the log names the relay', () => {
        expect(result.scene.logs.join('\n')).toContain(
          `inbound relayed: adapter=slack exid=1764460900.000200 → grove=${GROVE_PEER}`,
        );
      });
    });

    when(
      '[t1] the peer grove finds no seat for it, or no tree, or two trees',
      () => {
        then(
          'each settles unrouted, and the log names why, so slack never resends it',
          async () => {
            const outcomes = ['UNROUTED', 'NO_TREE', 'TWO_TREES'] as const;
            for (const answerOfPeer of outcomes) {
              const scene = await genScene({
                slug: `phone-relay-case3-t1-${answerOfPeer.toLowerCase()}`,
                answer: async () => ({ outcome: answerOfPeer }),
              });
              const outcome = await setPhoneTextFromInboundOrRelay(
                {
                  treeDirs: [scene.treeDir],
                  text: asReply({ home: GROVE_PEER }),
                },
                scene.context,
              );
              expect(outcome).toEqual({ outcome: 'UNROUTED' });
              expect(scene.logs.join('\n')).toContain(
                `inbound relayed, unrouted there (${answerOfPeer})`,
              );
            }
          },
        );
      },
    );

    when('[t2] the grove connection faults', () => {
      then(
        'it throws a malfunction that names the grove and the fix, so slack resends',
        async () => {
          const scene = await genScene({
            slug: 'phone-relay-case3-t2',
            answer: async () => {
              throw new MalfunctionError('ssh: connect to tidepool refused');
            },
          });
          const error = await getError(
            setPhoneTextFromInboundOrRelay(
              {
                treeDirs: [scene.treeDir],
                text: asReply({ home: GROVE_PEER }),
              },
              scene.context,
            ),
          );
          expect(error).toBeInstanceOf(MalfunctionError);
          expect(error.message).toContain(
            'the inbound relay to its grove failed',
          );
          expect(error.message).toContain(GROVE_PEER);
          expect(error.message).toContain('over the tailnet');
          expect(scene.logs.join('\n')).toContain('inbound relay failed');
        },
      );
    });

    when('[t3] the grove connection throws a defect', () => {
      then('the defect halts as it came, unwrapped', async () => {
        const scene = await genScene({
          slug: 'phone-relay-case3-t3',
          answer: async () => {
            throw new TypeError('read a field of undefined');
          },
        });
        const error = await getError(
          setPhoneTextFromInboundOrRelay(
            { treeDirs: [scene.treeDir], text: asReply({ home: GROVE_PEER }) },
            scene.context,
          ),
        );
        expect(error).toBeInstanceOf(TypeError);
      });
    });

    when('[t4] the peer grove answers an unknown shape', () => {
      then('it throws a malfunction, never a guess', async () => {
        const scene = await genScene({
          slug: 'phone-relay-case3-t4',
          answer: async () => ({ outcome: 'LANDED' }),
        });
        const error = await getError(
          setPhoneTextFromInboundOrRelay(
            { treeDirs: [scene.treeDir], text: asReply({ home: GROVE_PEER }) },
            scene.context,
          ),
        );
        expect(error).toBeInstanceOf(MalfunctionError);
        expect(error.message).toContain('unknown shape');
      });
    });
  });
});
