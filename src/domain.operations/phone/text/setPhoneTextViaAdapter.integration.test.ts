import { ConstraintError, MalfunctionError } from 'helpful-errors';
import { join } from 'path';
import { genTempDir, getError, given, then, useThen, when } from 'test-fns';

import { genKeyShaped } from '@src/.test/utils/genKeyShaped';
import { genPhoneContextOfAdaptersUnused } from '@src/.test/utils/genPhoneContextOfAdaptersUnused';
import { genPhoneKeyrackFake } from '@src/.test/utils/genPhoneKeyrackFake';
import { genSdkSlackLookupUnused } from '@src/.test/utils/genSdkSlackLookupUnused';
import { genSdkSlackReplyUnused } from '@src/.test/utils/genSdkSlackReplyUnused';
import { getAllPhoneMailboxEntries } from '@src/.test/utils/getAllPhoneMailboxEntries';
import { daoPhoneAdapterSends } from '@src/access/daos/daoPhoneAdapterSends';
import { daoPhoneContacts } from '@src/access/daos/daoPhoneContacts';
import { daoPhoneMailbox } from '@src/access/daos/daoPhoneMailbox';
import type { SdkSlack, SdkSlackOutcome } from '@src/access/sdks/sdkSlack';
import { PhoneAddress } from '@src/domain.objects/phone/PhoneAddress';
import { PhoneSelf } from '@src/domain.objects/phone/PhoneSelf';
import { PhoneTextRecord } from '@src/domain.objects/phone/PhoneTextRecord';

import { PHONE_SLACK_KEYS } from '../adapters/slack/PHONE_SLACK_KEYS';
import { asPhoneTargetFromInput } from '../address/asPhoneTargetFromInput';
import { asPhoneTargetOfAdapterFromInput } from '../address/asPhoneTargetOfAdapterFromInput';
import type { PhoneContext } from '../PhoneContext';
import { assertPhoneTextHasNoSecret } from './assertPhoneTextHasNoSecret';
import { delPhoneText } from './delPhoneText';
import { PHONE_ADAPTER_SENDS_CAP } from './PHONE_ADAPTER_SENDS_CAP';
import { setPhoneText } from './setPhoneText';
import { PHONE_ADAPTER_STRAY_REASON } from './setPhoneTextsViaAdapterFaultedIfStale';
import { setPhoneTextViaAdapter } from './setPhoneTextViaAdapter';

const GROVE = 'bert-laptop';
const TREE = 'svc-lessons.beav.feat-book-a-lesson';
const BERT = 'phone://slack=sandpine/member=bert';
const WORKSPACE = 'phone://slack=sandpine';

// fakes of the real shapes, never live values
const TOKEN = 'fake-slack-bot-token-test';
const MEMBER_ID = 'U0FAKE0001';

/**
 * .what = a mechanic seat with bert as a contact, and a slack whose every post answers `post`
 */
const genScene = async (input: {
  slug: string;
  isContact?: boolean;
  keys?: 'all' | 'no-token' | 'no-member';
  relockAfterReads?: number;
  lockedKeys?: string[];
  post?: () => Promise<SdkSlackOutcome<{ ts: string }>>;
}) => {
  const gitRoot = genTempDir({ slug: input.slug });
  const treeDir = join(gitRoot, 'sandpine', '_worktrees', TREE);
  const self = new PhoneSelf({
    serial: '20fa7ac9-4dfc-4cbc-be9f-7685b5672a14',
    treeDir,
    address: new PhoneAddress({ grove: GROVE, tree: TREE, clone: 'mechanic' }),
  });
  if (input.isContact ?? true)
    await daoPhoneContacts.set({
      treeDir,
      clone: 'mechanic',
      addresses: [BERT],
    });
  const keys = input.keys ?? 'all';
  // .note = deliberate mutation: the fake keyrack reads this list, and a keyrack del removes from it
  const keyList: Parameters<typeof genPhoneKeyrackFake>[0]['keys'] = [];
  const dels: string[] = [];
  const keyrack = genPhoneKeyrackFake({
    relockAfterReads: input.relockAfterReads,
    lockedKeys: input.lockedKeys,
    keys: keyList,
  });
  keyList.push(
    ...[
      ...(keys === 'no-token'
        ? []
        : [
            {
              key: PHONE_SLACK_KEYS.token,
              reach: WORKSPACE,
              secret: TOKEN,
              vault: 'os.secure',
            },
          ]),
      ...(keys === 'no-member'
        ? []
        : [
            {
              key: PHONE_SLACK_KEYS.member,
              reach: BERT,
              secret: MEMBER_ID,
              vault: 'os.secure',
            },
          ]),
    ],
  );
  const posts: Parameters<SdkSlack['postMessage']>[0][] = [];
  // .note = deliberate mutation: each add to the replies roll, and how many posts preceded it
  const rollAdds: { treeDir: string; postsBefore: number }[] = [];
  const context: PhoneContext = {
    ...genPhoneContextOfAdaptersUnused({
      daemonRegistry: {
        findsertOfReplies: async ({ treeDir }) => {
          rollAdds.push({ treeDir, postsBefore: posts.length });
        },
      },
      sdkSlack: {
        authTest: async () => {
          throw new MalfunctionError('a send must not call auth.test');
        },
        postMessage: async (call) => {
          posts.push(call);
          return input.post
            ? input.post()
            : { kind: 'OK', ts: `1764446400.00000${posts.length}` };
        },
        ...genSdkSlackReplyUnused(),
        ...genSdkSlackLookupUnused(),
      },
    }),
    gitRoot,
    forestDir: join(gitRoot, '.git.forest'),
    groveSelf: GROVE,
    keyrackGet: keyrack.keyrackGet,
    // the unlock a locked key triggers fails, as it does for a human who is away
    // a keyrack del removes the key it names, at the reach it names
    shx: async (command) => {
      if (!command.includes('keyrack del'))
        throw new Error('keyrack unlock: the vault is out of reach');
      dels.push(command);
      const key = /--key (\S+)/.exec(command)?.[1] ?? '';
      const reach = /--reach (\S+)/.exec(command)?.[1] ?? null;
      const at = keyList.findIndex(
        (one) => one.key === key && one.reach === reach,
      );
      if (at >= 0) keyList.splice(at, 1);
      return { stdout: '', stderr: '' };
    },
    sdkClone: {
      getAllClones: async () => [],
      say: async () => {
        throw new MalfunctionError('a slack text must not be said to a clone');
      },
    },
    sdkGrove: {
      call: async () => {
        throw new MalfunctionError('a slack text must not cross groves');
      },
    },
  };
  return { treeDir, self, context, posts, dels, keyList, rollAdds };
};

describe('setPhoneText via the slack adapter', () => {
  given('[case1][i005] a seat whose contact and keys are all set', () => {
    when('[t0] it texts bert, then replies in the thread', () => {
      const result = useThen('each send is delivered', async () => {
        const scene = await genScene({ slug: 'phone-adapter-case1' });
        const first = await setPhoneText(
          {
            into: [BERT],
            what: 'the book-a-lesson pr is ready',
            re: null,
            self: scene.self,
          },
          scene.context,
        );
        const reply = await setPhoneText(
          {
            into: [BERT],
            what: 'ci is green too',
            re: first.entries[0]!.record.uuid.slice(0, 8),
            self: scene.self,
          },
          scene.context,
        );
        const entries = await getAllPhoneMailboxEntries({
          treeDir: scene.treeDir,
          clone: 'mechanic',
        });
        return {
          first,
          reply,
          entries,
          posts: scene.posts,
          rollAdds: scene.rollAdds,
          treeDir: scene.treeDir,
        };
      });

      then('the text is DELIVERED, with the far-end id on its record', () => {
        expect(result.first.entries[0]!.record.status).toEqual('DELIVERED');
        expect(result.first.entries[0]!.record.exid).toEqual(
          '1764446400.000001',
        );
      });

      then('the post goes to the member id, signed by the seat', () => {
        expect(result.posts[0]).toEqual({
          token: TOKEN,
          channel: MEMBER_ID,
          text: `the book-a-lesson pr is ready\n— phone://grove=${GROVE}/tree=${TREE}/clone=mechanic`,
          threadTs: null,
        });
      });

      then('the reply threads on the first text', () => {
        expect(result.posts[1]?.threadTs).toEqual('1764446400.000001');
        expect(result.reply.entries[0]!.record.re).toEqual(
          result.first.entries[0]!.record.uuid,
        );
      });

      then('the seat keeps only its out copies', () => {
        expect(
          result.entries.every((entry) => entry.record.way === 'out'),
        ).toEqual(true);
      });

      then(
        "the seat's own tree is woken, so the grove daemon hears bert's answer (F18)",
        () => {
          expect(result.first.treeDirsToWake).toEqual([result.treeDir]);
          expect(result.reply.treeDirsToWake).toEqual([result.treeDir]);
        },
      );

      then(
        "the seat's own tree is filed on the replies roll before each post, so a kill after the post can not lose the reply",
        () => {
          expect(result.rollAdds).toEqual([
            { treeDir: result.treeDir, postsBefore: 0 },
            { treeDir: result.treeDir, postsBefore: 1 },
          ]);
        },
      );
    });

    when('[t1] the app hears no replies', () => {
      const result = useThen('it is sent', async () => {
        const scene = await genScene({ slug: 'phone-slack-case1-t1' });
        const slack = scene.context.adapters.slack;
        if (!slack || slack.kind === 'grove')
          throw new MalfunctionError('the scene lacks its slack adapter');
        const sent = await setPhoneText(
          {
            into: [BERT],
            what: 'the book-a-lesson pr is ready',
            re: null,
            self: scene.self,
          },
          {
            ...scene.context,
            adapters: {
              ...scene.context.adapters,
              slack: { ...slack, receive: null },
            },
          },
        );
        return { sent, rollAdds: scene.rollAdds };
      });

      then(
        'it is DELIVERED, and no daemon is woken nor tree filed, since none will hear',
        () => {
          expect(result.sent.entries[0]!.record.status).toEqual('DELIVERED');
          expect(result.sent.treeDirsToWake).toEqual([]);
          expect(result.rollAdds).toEqual([]);
        },
      );
    });
  });

  given('[case2] a send that a gate stops before a byte leaves', () => {
    when('[t0] bert is not in the seat’s book', () => {
      const result = useThen('it is refused', async () => {
        const scene = await genScene({
          slug: 'phone-adapter-case2-t0',
          isContact: false,
        });
        const error = await getError(
          setPhoneText(
            { into: [BERT], what: 'hi', re: null, self: scene.self },
            scene.context,
          ),
        );
        return { message: error.message, posts: scene.posts };
      });

      then('the refusal names the human-only command', () => {
        expect(result.message).toContain(`${BERT} is not a contact`);
        expect(result.message).toContain('you: phone://grove=');
        expect(result.message).toContain(
          'who you may text: rhx phone.contacts get',
        );
        expect(result.message).toContain(
          `rhx phone.contacts set --address ${BERT}`,
        );
        expect(result.posts).toEqual([]);
      });
    });

    when('[t1] the body carries a slack token', () => {
      const result = useThen('it is refused', async () => {
        const scene = await genScene({ slug: 'phone-adapter-case2-t1' });
        const error = await getError(
          setPhoneText(
            {
              into: [BERT],
              what: `the token is ${genKeyShaped({ kind: 'slack' })}`,
              re: null,
              self: scene.self,
            },
            scene.context,
          ),
        );
        const entries = await getAllPhoneMailboxEntries({
          treeDir: scene.treeDir,
          clone: 'mechanic',
        });
        return { message: error.message, posts: scene.posts, entries };
      });

      then(
        'the refusal names the kind, never the span, and no record is written',
        () => {
          expect(result.message).toContain('a slack token');
          expect(result.message).not.toContain(
            genKeyShaped({ kind: 'slack' }).slice(0, 15),
          );
          expect(result.posts).toEqual([]);
          expect(result.entries).toEqual([]);
        },
      );
    });

    when('[t2] the workspace has no token', () => {
      const result = useThen('it is refused', async () => {
        const scene = await genScene({
          slug: 'phone-adapter-case2-t2',
          keys: 'no-token',
        });
        const error = await getError(
          setPhoneText(
            { into: [BERT], what: 'hi', re: null, self: scene.self },
            scene.context,
          ),
        );
        return { message: error.message, posts: scene.posts };
      });

      then('the refusal names the gen command for the workspace', () => {
        expect(result.message).toContain(
          `rhx phone.auth gen --reach ${WORKSPACE} --vault <vault>`,
        );
        expect(result.posts).toEqual([]);
      });
    });

    when('[t3] the seat already sent its cap this minute', () => {
      const result = useThen('it is refused', async () => {
        const scene = await genScene({ slug: 'phone-adapter-case2-t3' });
        const nowMs = Date.now();
        for (const index of Array.from(
          { length: PHONE_ADAPTER_SENDS_CAP.count },
          (_, at) => at,
        ))
          await daoPhoneAdapterSends.set({
            treeDir: scene.treeDir,
            clone: 'mechanic',
            send: { uuid: `seed-${index}`, to: BERT, atMs: nowMs - 30_000 },
            withinMs: PHONE_ADAPTER_SENDS_CAP.withinMs,
          });
        const error = await getError(
          setPhoneText(
            { into: [BERT], what: 'hi', re: null, self: scene.self },
            scene.context,
          ),
        );
        return { message: error.message, posts: scene.posts };
      });

      then('the refusal says how long until the next one may go', () => {
        expect(result.message).toContain(
          'sent 300 of 300 texts to outside apps this minute',
        );
        expect(result.message).toMatch(/the next one may go in \d+ s/);
        expect(result.posts).toEqual([]);
      });
    });

    when('[t4] a human and a clone in one send', () => {
      const result = useThen('it is refused', async () => {
        const scene = await genScene({ slug: 'phone-adapter-case2-t4' });
        const error = await getError(
          setPhoneText(
            {
              into: [BERT, `phone://grove=${GROVE}/tree=${TREE}/clone=foreman`],
              what: 'hi',
              re: null,
              self: scene.self,
            },
            scene.context,
          ),
        );
        return { message: error.message, posts: scene.posts };
      });

      then('the refusal says a human gets their own text', () => {
        expect(result.message).toContain('goes alone');
        expect(result.message).toMatchSnapshot();
        expect(result.posts).toEqual([]);
      });
    });
  });

  given('[case3][i005] slack answers with a fault', () => {
    when('[t0] slack refuses the channel', () => {
      const result = useThen('the text is REFUSED with a fix', async () => {
        const scene = await genScene({
          slug: 'phone-adapter-case3-t0',
          post: async () => ({ kind: 'NOT_OK', error: 'channel_not_found' }),
        });
        return setPhoneText(
          { into: [BERT], what: 'hi', re: null, self: scene.self },
          scene.context,
        );
      });

      then('the record is REFUSED, and its reason names a fix', () => {
        expect(result.entries[0]!.record.status).toEqual('REFUSED');
        expect(result.entries[0]!.record.reason).toContain('fix:');
        expect(result.entries[0]!.record.exid).toEqual(null);
      });
    });

    when('[t0b] slack refuses the id as no member by it', () => {
      const result = useThen(
        'the id is cleared, and the fix names the set',
        async () => {
          const scene = await genScene({
            slug: 'phone-adapter-case3-t0b',
            post: async () => ({ kind: 'NOT_OK', error: 'user_not_found' }),
          });
          const sent = await setPhoneText(
            { into: [BERT], what: 'hi', re: null, self: scene.self },
            scene.context,
          );
          // the next send meets the absent key before a post
          const error = await getError(
            setPhoneText(
              { into: [BERT], what: 'hi again', re: null, self: scene.self },
              scene.context,
            ),
          );
          return { sent, error, scene };
        },
      );

      then(
        'the record is REFUSED, and its reason names the set command',
        () => {
          expect(result.sent.entries[0]!.record.status).toEqual('REFUSED');
          expect(result.sent.entries[0]!.record.reason).toContain(
            `rhx phone.contacts set --address ${BERT} --for @:mechanic`,
          );
          expect(result.sent.entries[0]!.record.reason).toMatchSnapshot();
        },
      );

      then(
        'the member id is cleared from the keyrack, and the token is kept',
        () => {
          expect(result.scene.dels).toEqual([
            `rhx keyrack del --owner ehmpath --key ${PHONE_SLACK_KEYS.member} --env all --org @all --reach ${BERT}`,
          ]);
          expect(result.scene.keyList).toHaveLength(1);
          expect(result.scene.keyList[0]!.key).toEqual(PHONE_SLACK_KEYS.token);
        },
      );

      then(
        'the next send is refused for the absent id, with no second post',
        () => {
          expect(result.error.message).toContain('the keyrack lacks');
          expect(result.scene.posts).toHaveLength(1);
        },
      );
    });

    when('[t0c] slack refuses the member as deactivated', () => {
      const result = useThen(
        'the id is kept, and the fix drops the contact',
        async () => {
          const scene = await genScene({
            slug: 'phone-adapter-case3-t0c',
            post: async () => ({ kind: 'NOT_OK', error: 'user_disabled' }),
          });
          const sent = await setPhoneText(
            { into: [BERT], what: 'hi', re: null, self: scene.self },
            scene.context,
          );
          return { sent, scene };
        },
      );

      then('the record is REFUSED, and the fix names the del', () => {
        expect(result.sent.entries[0]!.record.status).toEqual('REFUSED');
        expect(result.sent.entries[0]!.record.reason).toContain(
          `rhx phone.contacts del --address ${BERT} --for @:<clone>`,
        );
        expect(result.sent.entries[0]!.record.reason).toMatchSnapshot();
      });

      then('the id is kept: no keyrack del ran', () => {
        expect(result.scene.dels).toEqual([]);
        expect(result.scene.keyList).toHaveLength(2);
      });
    });

    when('[t0d] slack says internal_error, then ok with no ts', () => {
      const result = useThen('each is FAULTED, and keeps the id', async () => {
        const answers: SdkSlackOutcome<{ ts: string }>[] = [
          { kind: 'NOT_OK', error: 'internal_error' },
          { kind: 'OK', ts: '' },
        ];
        const scene = await genScene({
          slug: 'phone-adapter-case3-t0d',
          post: async () => answers.shift()!,
        });
        const internal = await setPhoneText(
          { into: [BERT], what: 'hi', re: null, self: scene.self },
          scene.context,
        );
        const noTs = await setPhoneText(
          { into: [BERT], what: 'hi again', re: null, self: scene.self },
          scene.context,
        );
        return { internal, noTs, scene };
      });

      then('each record is FAULTED, and says slack may have it', () => {
        expect(result.internal.entries[0]!.record.status).toEqual('FAULTED');
        expect(result.internal.entries[0]!.record.reason).toContain(
          'slack said internal_error; slack may have it',
        );
        expect(result.noTs.entries[0]!.record.status).toEqual('FAULTED');
        expect(result.noTs.entries[0]!.record.exid).toEqual(null);
        expect(result.noTs.entries[0]!.record.reason).toContain(
          'named no message id; slack may have it',
        );
        expect(result.scene.dels).toEqual([]);
      });
    });

    when('[t1] slack times out', () => {
      const result = useThen('the text is FAULTED', async () => {
        const scene = await genScene({
          slug: 'phone-adapter-case3-t1',
          post: async () => ({ kind: 'TIMEOUT' }),
        });
        return setPhoneText(
          { into: [BERT], what: 'hi', re: null, self: scene.self },
          scene.context,
        );
      });

      then('the record is FAULTED, and says slack may have it', () => {
        expect(result.entries[0]!.record.status).toEqual('FAULTED');
        expect(result.entries[0]!.record.reason).toContain('may have it');
      });
    });

    when('[t2] the post throws', () => {
      const result = useThen(
        'the text is FAULTED, never left QUEUED',
        async () => {
          const scene = await genScene({
            slug: 'phone-adapter-case3-t2',
            post: async () => {
              throw Object.assign(new Error('socket hang up'), {
                code: 'ECONNRESET',
              });
            },
          });
          return setPhoneText(
            { into: [BERT], what: 'hi', re: null, self: scene.self },
            scene.context,
          );
        },
      );

      then('the record is FAULTED with the thrown reason', () => {
        expect(result.entries[0]!.record.status).toEqual('FAULTED');
        expect(result.entries[0]!.record.reason).toContain('socket hang up');
      });

      then('the reason says a resend is not safe blind', () => {
        expect(result.entries[0]!.record.reason).toContain(
          'check before a resend',
        );
      });
    });

    when('[t2b] the post hits a defect, not a fault', () => {
      const result = useThen(
        'the text settles FAULTED, and the defect fails loud',
        async () => {
          const scene = await genScene({
            slug: 'phone-adapter-case3-t2b',
            post: async () => {
              throw new TypeError('cannot read the answer');
            },
          });
          const error = await getError(
            setPhoneText(
              { into: [BERT], what: 'hi', re: null, self: scene.self },
              scene.context,
            ),
          );
          const entries = await getAllPhoneMailboxEntries({
            treeDir: scene.treeDir,
            clone: 'mechanic',
          });
          return { error, entries };
        },
      );

      then('the defect is thrown whole', () => {
        expect(result.error.name).toEqual('TypeError');
        expect(result.error.message).toEqual('cannot read the answer');
      });

      then('the record is FAULTED, never left QUEUED', () => {
        expect(result.entries).toHaveLength(1);
        expect(result.entries[0]!.record.status).toEqual('FAULTED');
      });
    });

    when('[t3] the seat replies to the text that settled FAULTED', () => {
      const result = useThen('the reply is refused before a post', async () => {
        const scene = await genScene({
          slug: 'phone-adapter-case3-t3',
          post: async () => ({ kind: 'TIMEOUT' }),
        });
        const faulted = await setPhoneText(
          { into: [BERT], what: 'hi', re: null, self: scene.self },
          scene.context,
        );
        const alias = faulted.entries[0]!.record.uuid.slice(0, 8);
        const postsBefore = scene.posts.length;
        const error = await getError(
          setPhoneText(
            { into: [BERT], what: 'and again', re: alias, self: scene.self },
            scene.context,
          ),
        );
        return {
          alias,
          message: error.message,
          postsAfter: scene.posts.length - postsBefore,
        };
      });

      then(
        'the refusal names the text, why it has no thread, and the fresh send',
        () => {
          expect(result.message).toContain(
            `text ${result.alias} has no slack thread to reply in`,
          );
          expect(result.message).toContain(
            'it settled FAULTED, so slack never named a thread for it',
          );
          expect(result.message).toContain(
            `send a fresh text instead: rhx phone.text set --into ${BERT} --what '...'`,
          );
        },
      );

      then('no post leaves', () => {
        expect(result.postsAfter).toEqual(0);
      });
    });
  });

  given('[case5] a slack text a crashed send left QUEUED', () => {
    const genStray = async (input: { slug: string }) => {
      const scene = await genScene({ slug: input.slug });
      const stray = await daoPhoneMailbox.gen({
        treeDir: scene.treeDir,
        clone: 'mechanic',
        record: new PhoneTextRecord({
          uuid: '7f3e9a02-41c6-4b0e-9d2a-0c5e8f1a3b77',
          way: 'out',
          group: null,
          re: null,
          from: `phone://grove=${GROVE}/tree=${TREE}/clone=mechanic`,
          to: BERT,
          what: 'the book-a-lesson pr is ready',
          status: 'QUEUED',
          reason: null,
          exid: null,
        }),
      });
      return { scene, stray };
    };

    when('[t0] its sender withdraws it', () => {
      const result = useThen('the withdraw is refused', async () => {
        const { scene, stray } = await genStray({
          slug: 'phone-adapter-case5-t0',
        });
        const error = await getError(
          delPhoneText(
            { text: '7f3e9a02', self: scene.self },
            { ...scene.context, log: () => {} },
          ),
        );
        const after = await daoPhoneMailbox.getOne({ path: stray.path });
        return { message: error.message, after };
      });

      then(
        'the stray settles FAULTED, never WITHDRAWN, since slack may have it',
        () => {
          expect(result.after.record.status).toEqual('FAULTED');
          expect(result.after.record.reason).toEqual(
            PHONE_ADAPTER_STRAY_REASON,
          );
          expect(result.message).toContain('was already FAULTED');
        },
      );
    });

    when('[t1] the seat sends a new text', () => {
      const result = useThen('the stray is swept first', async () => {
        const { scene, stray } = await genStray({
          slug: 'phone-adapter-case5-t1',
        });
        const sent = await setPhoneText(
          { into: [BERT], what: 'ci is green', re: null, self: scene.self },
          scene.context,
        );
        const after = await daoPhoneMailbox.getOne({ path: stray.path });
        return { sent, after };
      });

      then('the stray is FAULTED and the new text is DELIVERED', () => {
        expect(result.after.record.status).toEqual('FAULTED');
        expect(result.sent.entries[0]!.record.status).toEqual('DELIVERED');
      });
    });

    when('[t2] a live send owns its claim', () => {
      const result = useThen('the withdraw is refused as mid-say', async () => {
        const { scene, stray } = await genStray({
          slug: 'phone-adapter-case5-t2',
        });
        await daoPhoneMailbox.genClaim({ path: stray.path, act: 'say' });
        const error = await getError(
          delPhoneText(
            { text: '7f3e9a02', self: scene.self },
            { ...scene.context, log: () => {} },
          ),
        );
        const after = await daoPhoneMailbox.getOne({ path: stray.path });
        await daoPhoneMailbox.delClaim({ path: stray.path });
        return { message: error.message, after };
      });

      then('the text stays QUEUED, untouched mid-emit', () => {
        expect(result.after.record.status).toEqual('QUEUED');
        expect(result.message).toContain('mid-say right now');
      });
    });
  });

  given('[case4] an address cast', () => {
    when('[t0] a slack address', () => {
      then('it casts to the slack adapter, canonical', () => {
        const target = asPhoneTargetFromInput(
          { raw: BERT, self: { grove: GROVE, tree: TREE } },
          genPhoneContextOfAdaptersUnused(),
        );
        expect(
          target.adapter === 'grove' ? 'grove' : target.adapter.name,
        ).toEqual('slack');
        expect(target.address).toMatchObject({ canonical: BERT });
      });
    });
  });

  given('[case6][i002] a text that carries a credential of each kind', () => {
    // fakes of each real shape, never live values
    const SECRETS = [
      {
        what: `token ${genKeyShaped({ kind: 'slack' })}`,
        span: genKeyShaped({ kind: 'slack' }).slice(0, 15),
      },
      { what: 'GH=ghp_abcdefghijklmnopqrstuvwxyz0123', span: 'ghp_abcdef' },
      { what: `key ${genKeyShaped({ kind: 'aws' })} here`, span: 'AKIAABCDEF' },
      {
        what: `ANTHROPIC_API_KEY=${genKeyShaped({ kind: 'anthropic' })}`,
        span: 'sk-ant-api03',
      },
      { what: genKeyShaped({ kind: 'privateKey' }), span: 'BEGIN OPENSSH' },
      {
        what: 'Authorization: Bearer abcdefghijklmnopqrstuvwxyz',
        span: 'abcdefghijklmnop',
      },
      {
        what: 'cookie eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiJiZXJ0In0.c2lnbmF0dXJlLWZha2U',
        span: 'eyJhbGciOi',
      },
    ];

    when('[t0] the seat sends each to bert', () => {
      const result = useThen(
        'each is refused before a byte leaves',
        async () => {
          const scene = await genScene({ slug: 'phone-adapter-case6' });
          const messages: string[] = [];
          for (const { what } of SECRETS) {
            const error = await getError(
              setPhoneText(
                { into: [BERT], what, re: null, self: scene.self },
                scene.context,
              ),
            );
            messages.push(error.message);
          }
          const entries = await getAllPhoneMailboxEntries({
            treeDir: scene.treeDir,
            clone: 'mechanic',
          });
          return { messages, entries, posts: scene.posts };
        },
      );

      then('each of the seven kinds is named in its refusal', () => {
        expect(result.messages).toHaveLength(7);
        const kinds = result.messages.flatMap(
          (message) =>
            message.match(/looks like (.+); it was not sent/)?.[1] ?? [],
        );
        expect(kinds).toEqual([
          'a slack token',
          'a github token',
          'an aws access key',
          'an openai or anthropic key',
          'a private key',
          'a bearer token',
          'a jwt',
        ]);
      });

      then('no post leaves, and no copy is written', () => {
        expect(result.posts).toEqual([]);
        expect(result.entries).toEqual([]);
      });

      then('no refusal echoes the secret it found', () => {
        result.messages.forEach((message, index) =>
          expect(message).not.toContain(SECRETS[index]!.span),
        );
      });

      then('the refusals match the snapshot', () => {
        expect(result.messages.join('\n---\n')).toMatchSnapshot();
      });
    });
  });

  given('[case7] the keyrack relocks mid-send', () => {
    when('[t0] the keys were read once, then every read throws', () => {
      const result = useThen('the send still settles DELIVERED', async () => {
        // the send needs two keys (the token and the member id): two reads, then the lock
        const scene = await genScene({
          slug: 'phone-adapter-case7-t0',
          relockAfterReads: 2,
        });
        const sent = await setPhoneText(
          { into: [BERT], what: 'hi', re: null, self: scene.self },
          scene.context,
        );
        return { sent, posts: scene.posts };
      });

      then('the text is DELIVERED; the post never read the keyrack', () => {
        expect(result.sent.entries[0]!.record.status).toEqual('DELIVERED');
        expect(result.posts).toHaveLength(1);
      });

      then('the record never says the far end may have it', () => {
        expect(result.sent.entries[0]!.record.reason ?? '').not.toContain(
          'may have it',
        );
      });
    });

    when('[t1] the keyrack throws on the very first read', () => {
      const result = useThen(
        'the send fails before a copy is written',
        async () => {
          const scene = await genScene({
            slug: 'phone-adapter-case7-t1',
            relockAfterReads: 0,
          });
          const error = await getError(
            setPhoneText(
              { into: [BERT], what: 'hi', re: null, self: scene.self },
              scene.context,
            ),
          );
          const entries = await getAllPhoneMailboxEntries({
            treeDir: scene.treeDir,
            clone: 'mechanic',
          });
          return { error, entries, posts: scene.posts };
        },
      );

      then(
        'the keyrack fault is thrown, not read as a maybe-landed text',
        () => {
          expect(result.error.message).toContain('relocked mid-send');
          expect(result.entries).toEqual([]);
          expect(result.posts).toEqual([]);
        },
      );
    });
  });

  given('[case9] the keyrack reads the token as locked', () => {
    when('[t0] the seat texts bert, and the unlock does not grant it', () => {
      const result = useThen('the send is refused', async () => {
        const scene = await genScene({
          slug: 'phone-adapter-case9-t0',
          lockedKeys: [PHONE_SLACK_KEYS.token],
        });
        const error = await getError(
          setPhoneText(
            { into: [BERT], what: 'hi', re: null, self: scene.self },
            scene.context,
          ),
        );
        const entries = await getAllPhoneMailboxEntries({
          treeDir: scene.treeDir,
          clone: 'mechanic',
        });
        return { message: error.message, posts: scene.posts, entries };
      });

      then('the refusal names the unlock a human runs', () => {
        expect(result.message).toContain('rhx keyrack unlock --owner ');
        expect(result.message).toContain(' --env ');
        expect(result.message).toContain('the vault is out of reach');
      });

      then('no post is made, and no record settles', () => {
        expect(result.posts).toEqual([]);
        expect(result.entries).toEqual([]);
      });

      then('the refusal matches the snapshot', () => {
        expect(result.message).toMatchSnapshot();
      });
    });
  });

  given('[case10] a gate refusal thrown inside the emit', () => {
    when('[t0] the pre-gate is bypassed, and the emit refuses the body', () => {
      const result = useThen(
        'the text settles REFUSED, never FAULTED',
        async () => {
          const scene = await genScene({ slug: 'phone-adapter-case10-t0' });
          const slack = scene.context.adapters.slack;
          if (slack?.kind !== 'app')
            throw new MalfunctionError('slack must be an app adapter');
          // a body the core pre-gate passes, whose emit gate refuses all the same
          const adapter = {
            ...slack,
            emit: async () => {
              assertPhoneTextHasNoSecret({
                what: `the token is ${genKeyShaped({ kind: 'slack' })}`,
              });
              throw new MalfunctionError('the gate must have refused');
            },
          };
          const error = await getError(
            setPhoneTextViaAdapter(
              {
                adapter,
                address: asPhoneTargetOfAdapterFromInput(
                  { raw: BERT },
                  scene.context,
                ).address,
                what: 'hi',
                re: null,
                self: scene.self,
              },
              scene.context,
            ),
          );
          const entries = await getAllPhoneMailboxEntries({
            treeDir: scene.treeDir,
            clone: 'mechanic',
          });
          return { error, entries, posts: scene.posts };
        },
      );

      then('the refusal is rethrown whole', () => {
        expect(result.error).toBeInstanceOf(ConstraintError);
        expect(result.error.message).toContain('a slack token');
      });

      then('no record is FAULTED, and none may have landed', () => {
        expect(result.entries).toHaveLength(1);
        expect(result.entries[0]!.record.status).toEqual('REFUSED');
        expect(result.entries[0]!.record.reason).not.toContain('may have it');
        expect(result.posts).toEqual([]);
      });
    });
  });

  given('[case8][i002] a direct emit through the registry', () => {
    const genDirect = async (input: { what: string }) => {
      const scene = await genScene({ slug: 'phone-adapter-case8' });
      const adapter = scene.context.adapters.slack;
      if (adapter?.kind !== 'app')
        throw new MalfunctionError('slack must be an app adapter');
      const record = new PhoneTextRecord({
        uuid: '5d1c2e7a-8b40-4f19-a3c6-9e0b7d2f4a11',
        way: 'out',
        group: null,
        re: null,
        from: `phone://grove=${GROVE}/tree=${TREE}/clone=mechanic`,
        to: BERT,
        what: input.what,
        status: 'QUEUED',
        reason: null,
        exid: null,
      });
      const base = {
        record,
        address: asPhoneTargetOfAdapterFromInput({ raw: BERT }, scene.context)
          .address,
        self: record.from,
        credentials: [
          {
            key: PHONE_SLACK_KEYS.token,
            role: 'bearer' as const,
            reach: WORKSPACE,
            secret: TOKEN,
          },
          {
            key: PHONE_SLACK_KEYS.member,
            role: 'target' as const,
            reach: BERT,
            secret: MEMBER_ID,
          },
        ],
      };
      return { adapter, base, scene };
    };

    when('[t0] the body carries a slack token', () => {
      const result = useThen('emit and reply are both refused', async () => {
        const { adapter, base, scene } = await genDirect({
          what: `the token is ${genKeyShaped({ kind: 'slack' })}`,
        });
        const errorOfEmit = await getError(adapter.emit(base, scene.context));
        const errorOfReply = await getError(
          adapter.reply!({ ...base, target: { exid: '1.2' } }, scene.context),
        );
        return { errorOfEmit, errorOfReply, posts: scene.posts };
      });

      then('the registry adapter refuses, and no post leaves', () => {
        expect(result.errorOfEmit.message).toContain('a slack token');
        expect(result.errorOfReply.message).toContain('a slack token');
        expect(result.posts).toEqual([]);
      });
    });

    when('[t1] the body is plain words', () => {
      const result = useThen('the emit posts', async () => {
        const { adapter, base, scene } = await genDirect({ what: 'hi' });
        const outcome = await adapter.emit(base, scene.context);
        return { outcome, posts: scene.posts };
      });

      then('the gate passes it, and the post leaves', () => {
        expect(result.outcome.fate).toEqual('DELIVERED');
        expect(result.posts).toHaveLength(1);
      });
    });
  });
});
