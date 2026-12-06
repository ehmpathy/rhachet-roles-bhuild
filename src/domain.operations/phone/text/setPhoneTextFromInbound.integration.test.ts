import { MalfunctionError } from 'helpful-errors';
import { join } from 'path';
import { genTempDir, given, then, useThen, when } from 'test-fns';

import { genPhoneContextOfAdaptersUnused } from '@src/.test/utils/genPhoneContextOfAdaptersUnused';
import { genPhoneKeyrackFake } from '@src/.test/utils/genPhoneKeyrackFake';
import { getAllPhoneMailboxEntries } from '@src/.test/utils/getAllPhoneMailboxEntries';
import { daoPhoneContacts } from '@src/access/daos/daoPhoneContacts';
import { daoPhoneMailbox } from '@src/access/daos/daoPhoneMailbox';
import { PhoneInboundText } from '@src/domain.objects/phone/PhoneInboundText';
import { PhoneTextRecord } from '@src/domain.objects/phone/PhoneTextRecord';

import { PHONE_SLACK_KEYS } from '../adapters/slack/PHONE_SLACK_KEYS';
import { setPhoneTextFromInbound } from './setPhoneTextFromInbound';

const TREE = 'svc-lessons.beav.feat-book-a-lesson';
const SEAT = `phone://grove=bert-laptop/tree=${TREE}/clone=mechanic`;
const SEAT_FOREMAN = `phone://grove=bert-laptop/tree=${TREE}/clone=foreman`;
const BERT = 'phone://slack=sandpine/member=bert';
const MINA = 'phone://slack=sandpine/member=mina';
const THREAD = '1764460800.000100';

// fakes of the real shapes, never live values
const BERT_ID = 'U0FAKE0001';
const MINA_ID = 'U0FAKE0002';

/**
 * .what = a tree whose mechanic texted bert on slack, the far end's id on its out copy
 * .note = bert is a contact of the seat, with his member id in the keyrack, unless a case says not
 */
const genScene = async (input: {
  slug: string;
  isContact?: boolean;
  isMemberIdSet?: boolean;
  isMinaTextedToo?: boolean;
}) => {
  const root = genTempDir({ slug: input.slug });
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
  if (input.isContact ?? true)
    await daoPhoneContacts.set({
      treeDir,
      clone: 'mechanic',
      addresses: [BERT],
    });
  // the foreman texted mina, and slack minted the same thread id for it [a003]
  if (input.isMinaTextedToo)
    await daoPhoneMailbox.gen({
      treeDir,
      clone: 'foreman',
      record: new PhoneTextRecord({
        ...out,
        uuid: '8e2f4b61-0c3d-4a7e-b915-2d6a8c0f3e72',
        from: SEAT_FOREMAN,
        to: MINA,
      }),
    });
  if (input.isMinaTextedToo)
    await daoPhoneContacts.set({
      treeDir,
      clone: 'foreman',
      addresses: [MINA],
    });
  const keyOfBert = {
    key: PHONE_SLACK_KEYS.member,
    reach: BERT,
    secret: BERT_ID,
    vault: 'os.secure',
  };
  const keyOfMina = { ...keyOfBert, reach: MINA, secret: MINA_ID };
  const keyrack = genPhoneKeyrackFake({
    keys: [
      ...((input.isMemberIdSet ?? true) ? [keyOfBert] : []),
      ...(input.isMinaTextedToo ? [keyOfMina] : []),
    ],
  });
  const logs: string[] = [];
  const context = {
    ...genPhoneContextOfAdaptersUnused(),
    keyrackGet: keyrack.keyrackGet,
    shx: async (): Promise<never> => {
      throw new MalfunctionError('the router must not shell out');
    },
    log: (line: string) => {
      logs.push(line);
    },
  };
  return { treeDir, out, context, logs };
};

const asReply = (input: { thread: string; exid: string; writer: string }) =>
  new PhoneInboundText({
    adapter: 'slack',
    reach: 'phone://slack=sandpine',
    thread: { exid: input.thread },
    home: null,
    writer: { exid: input.writer },
    what: 'nice, how many surfers?',
    exid: input.exid,
  });

describe('setPhoneTextFromInbound', () => {
  given(
    '[case1] a reply by the granted contact, in the thread a seat began',
    () => {
      when('[t0] it is routed twice', () => {
        const result = useThen('it lands once, in that seat', async () => {
          const scene = await genScene({ slug: 'phone-inbound-case1' });
          const reply = asReply({
            thread: THREAD,
            exid: '1764460900.000200',
            writer: BERT_ID,
          });
          const first = await setPhoneTextFromInbound(
            { treeDirs: [scene.treeDir], text: reply },
            scene.context,
          );
          const second = await setPhoneTextFromInbound(
            { treeDirs: [scene.treeDir], text: reply },
            scene.context,
          );
          const entries = await getAllPhoneMailboxEntries({
            treeDir: scene.treeDir,
            clone: 'mechanic',
          });
          return { first, second, entries, scene };
        });

        then('it is routed to the seat that sent the thread', () => {
          expect(result.first).toMatchObject({
            outcome: 'ROUTED',
            treeDir: result.scene.treeDir,
            clone: 'mechanic',
          });
        });

        then(
          'the seat has one QUEUED reply, from bert, as a re of its own text',
          () => {
            const ins = result.entries.filter(
              (entry) => entry.record.way === 'in',
            );
            expect(ins).toHaveLength(1);
            expect(ins[0]!.record).toMatchObject({
              re: result.scene.out.uuid,
              from: BERT,
              to: SEAT,
              status: 'QUEUED',
              exid: '1764460900.000200',
              what: 'nice, how many surfers?',
            });
          },
        );

        then(
          'a second arrival of the same reply lands no second record',
          () => {
            expect(result.second).toMatchObject({ outcome: 'ROUTED' });
            if (
              result.first.outcome !== 'ROUTED' ||
              result.second.outcome !== 'ROUTED'
            )
              throw new Error('both routes expected');
            expect(result.second.entry.path).toEqual(result.first.entry.path);
          },
        );
      });
    },
  );

  given('[case2] a reply in a thread no seat here began', () => {
    when('[t0] it is routed', () => {
      const result = useThen('it is dropped, logged', async () => {
        const scene = await genScene({ slug: 'phone-inbound-case2' });
        const outcome = await setPhoneTextFromInbound(
          {
            treeDirs: [scene.treeDir],
            text: asReply({
              thread: '1700000000.000999',
              exid: '1700000001.000001',
              writer: BERT_ID,
            }),
          },
          scene.context,
        );
        const entries = await getAllPhoneMailboxEntries({
          treeDir: scene.treeDir,
          clone: 'mechanic',
        });
        return { outcome, logs: scene.logs, entries };
      });

      then('the outcome is UNROUTED, and no inbox changed', () => {
        expect(result.outcome).toEqual({ outcome: 'UNROUTED' });
        expect(
          result.entries.filter((entry) => entry.record.way === 'in'),
        ).toEqual([]);
      });

      then('the drop is logged by ids, never by its words', () => {
        expect(result.logs.join('\n')).toContain(
          'inbound dropped: adapter=slack',
        );
        expect(result.logs.join('\n')).not.toContain('how many surfers');
      });
    });
  });

  given(
    "[case3][i007] a line in the seat's thread, by someone who is not the granted contact",
    () => {
      when('[t0] it is routed', () => {
        const result = useThen('it is refused', async () => {
          const scene = await genScene({ slug: 'phone-inbound-case3' });
          const outcome = await setPhoneTextFromInbound(
            {
              treeDirs: [scene.treeDir],
              text: asReply({
                thread: THREAD,
                exid: '1764460900.000300',
                writer: MINA_ID,
              }),
            },
            scene.context,
          );
          const entries = await getAllPhoneMailboxEntries({
            treeDir: scene.treeDir,
            clone: 'mechanic',
          });
          return { outcome, logs: scene.logs, entries };
        });

        then('the outcome is UNROUTED, and the seat hears naught', () => {
          expect(result.outcome).toEqual({ outcome: 'UNROUTED' });
          expect(
            result.entries.filter((entry) => entry.record.way === 'in'),
          ).toEqual([]);
        });

        then('the drop names the check it failed, never an id', () => {
          const log = result.logs.join('\n');
          expect(log).toContain('the writer is not the granted contact');
          expect(log).not.toContain(MINA_ID);
          expect(log).not.toContain(BERT_ID);
        });
      });
    },
  );

  given(
    '[case4][i007] a reply by bert, after a human revoked him from the seat',
    () => {
      when('[t0] it is routed', () => {
        const result = useThen('it is refused', async () => {
          const scene = await genScene({
            slug: 'phone-inbound-case4',
            isContact: false,
          });
          const outcome = await setPhoneTextFromInbound(
            {
              treeDirs: [scene.treeDir],
              text: asReply({
                thread: THREAD,
                exid: '1764460900.000400',
                writer: BERT_ID,
              }),
            },
            scene.context,
          );
          const entries = await getAllPhoneMailboxEntries({
            treeDir: scene.treeDir,
            clone: 'mechanic',
          });
          return { outcome, logs: scene.logs, entries };
        });

        then('the outcome is UNROUTED, and the seat hears naught', () => {
          expect(result.outcome).toEqual({ outcome: 'UNROUTED' });
          expect(
            result.entries.filter((entry) => entry.record.way === 'in'),
          ).toEqual([]);
        });

        then('the drop says the grant is gone', () => {
          expect(result.logs.join('\n')).toContain(
            'the contact is no longer granted',
          );
        });
      });
    },
  );

  given(
    '[case5][i007] a reply to a contact whose member id is not in the keyrack',
    () => {
      when('[t0] it is routed', () => {
        const result = useThen('it is refused', async () => {
          const scene = await genScene({
            slug: 'phone-inbound-case5',
            isMemberIdSet: false,
          });
          const outcome = await setPhoneTextFromInbound(
            {
              treeDirs: [scene.treeDir],
              text: asReply({
                thread: THREAD,
                exid: '1764460900.000500',
                writer: BERT_ID,
              }),
            },
            scene.context,
          );
          return { outcome, logs: scene.logs };
        });

        then(
          'the outcome is UNROUTED: with no id to compare, no writer is proven',
          () => {
            expect(result.outcome).toEqual({ outcome: 'UNROUTED' });
            expect(result.logs.join('\n')).toContain(
              'the contact has no id to prove a writer',
            );
          },
        );
      });
    },
  );

  given(
    '[case6][a003] two seats each texted a different contact, and slack minted one thread id for both',
    () => {
      when('[t0] bert and mina each reply in that thread', () => {
        const result = useThen(
          'each reply lands in the seat that texted its writer',
          async () => {
            const scene = await genScene({
              slug: 'phone-inbound-case6',
              isMinaTextedToo: true,
            });
            const ofBert = await setPhoneTextFromInbound(
              {
                treeDirs: [scene.treeDir],
                text: asReply({
                  thread: THREAD,
                  exid: '1764460900.000601',
                  writer: BERT_ID,
                }),
              },
              scene.context,
            );
            const ofMina = await setPhoneTextFromInbound(
              {
                treeDirs: [scene.treeDir],
                text: asReply({
                  thread: THREAD,
                  exid: '1764460900.000602',
                  writer: MINA_ID,
                }),
              },
              scene.context,
            );
            return { ofBert, ofMina };
          },
        );

        then("bert's reply lands in the mechanic, who texted bert", () => {
          expect(result.ofBert).toMatchObject({
            outcome: 'ROUTED',
            clone: 'mechanic',
          });
        });

        then("mina's reply lands in the foreman, who texted mina", () => {
          expect(result.ofMina).toMatchObject({
            outcome: 'ROUTED',
            clone: 'foreman',
          });
        });
      });
    },
  );

  given(
    '[case7][a003] a reply whose own id an earlier reply to another text already took',
    () => {
      when('[t0] it is routed', () => {
        const result = useThen('it is dropped, logged loud', async () => {
          const scene = await genScene({ slug: 'phone-inbound-case7' });
          const outOther = new PhoneTextRecord({
            ...scene.out,
            uuid: '3a9c7e15-6d2b-4f80-8c41-7b5e0d9a2f36',
            exid: '1764460800.000700',
          });
          await daoPhoneMailbox.gen({
            treeDir: scene.treeDir,
            clone: 'mechanic',
            record: outOther,
          });
          const first = await setPhoneTextFromInbound(
            {
              treeDirs: [scene.treeDir],
              text: asReply({
                thread: THREAD,
                exid: '1764460900.000777',
                writer: BERT_ID,
              }),
            },
            scene.context,
          );
          const second = await setPhoneTextFromInbound(
            {
              treeDirs: [scene.treeDir],
              text: asReply({
                thread: outOther.exid!,
                exid: '1764460900.000777',
                writer: BERT_ID,
              }),
            },
            scene.context,
          );
          return { first, second, logs: scene.logs };
        });

        then('the first lands', () => {
          expect(result.first).toMatchObject({ outcome: 'ROUTED' });
        });

        then('the second is UNROUTED, never a false ROUTED', () => {
          expect(result.second).toEqual({ outcome: 'UNROUTED' });
        });

        then(
          'the drop names the assumption that broke, never an id of a writer',
          () => {
            const log = result.logs.join('\n');
            expect(log).toContain('(a003)');
            expect(log).not.toContain(BERT_ID);
            expect(log).not.toContain('how many surfers');
          },
        );
      });
    },
  );

  given('[case8][i007] an adapter whose contact rule is not slack', () => {
    const genSceneOfRule = async (input: {
      slug: string;
      admits: { isAdmitted: true } | { isAdmitted: false; why: string };
    }) => {
      const scene = await genScene({ slug: input.slug });
      const slack = scene.context.adapters.slack;
      if (!slack || slack.kind === 'grove' || !slack.contact)
        throw new MalfunctionError('the slack app adapter is expected');
      const context = {
        ...scene.context,
        adapters: {
          ...scene.context.adapters,
          slack: {
            ...slack,
            contact: { ...slack.contact, admits: () => input.admits },
          },
        },
      };
      return { ...scene, context };
    };

    when('[t0] its rule admits a writer slack would refuse', () => {
      const result = useThen('it lands', async () => {
        const scene = await genSceneOfRule({
          slug: 'phone-inbound-case8-admits',
          admits: { isAdmitted: true },
        });
        return setPhoneTextFromInbound(
          {
            treeDirs: [scene.treeDir],
            text: asReply({
              thread: THREAD,
              exid: '1764460900.000801',
              writer: MINA_ID,
            }),
          },
          scene.context,
        );
      });

      then('the router follows the adapter, not a rule of its own', () => {
        expect(result).toMatchObject({ outcome: 'ROUTED' });
      });
    });

    when('[t1] its rule refuses a writer slack would admit', () => {
      const result = useThen('it is dropped', async () => {
        const scene = await genSceneOfRule({
          slug: 'phone-inbound-case8-refuses',
          admits: { isAdmitted: false, why: 'the room admits no one' },
        });
        const outcome = await setPhoneTextFromInbound(
          {
            treeDirs: [scene.treeDir],
            text: asReply({
              thread: THREAD,
              exid: '1764460900.000802',
              writer: BERT_ID,
            }),
          },
          scene.context,
        );
        return { outcome, logs: scene.logs };
      });

      then('it is UNROUTED, with the why the adapter gave', () => {
        expect(result.outcome).toEqual({ outcome: 'UNROUTED' });
        expect(result.logs.join('\n')).toContain('the room admits no one');
      });
    });
  });
});
