import { MalfunctionError } from 'helpful-errors';
import { join } from 'path';
import { genTempDir, getError, given, then, useThen, when } from 'test-fns';

import { genPhoneContextOfAdaptersUnused } from '@src/.test/utils/genPhoneContextOfAdaptersUnused';
import { genPhoneKeyrackFake } from '@src/.test/utils/genPhoneKeyrackFake';
import { genSdkSlackLookupUnused } from '@src/.test/utils/genSdkSlackLookupUnused';
import { genSdkSlackReplyUnused } from '@src/.test/utils/genSdkSlackReplyUnused';
import { daoPhoneContacts } from '@src/access/daos/daoPhoneContacts';
import { daoPhoneContactsUses } from '@src/access/daos/daoPhoneContactsUses';
import type { SdkSlack, SdkSlackOutcome } from '@src/access/sdks/sdkSlack';
import { PhoneAddress } from '@src/domain.objects/phone/PhoneAddress';
import { PhoneSelf } from '@src/domain.objects/phone/PhoneSelf';

import { PHONE_SLACK_KEYS } from '../adapters/slack/PHONE_SLACK_KEYS';
import { asPhoneKeyAddress } from '../auth/asPhoneKeyAddress';
import type { PhoneContext } from '../PhoneContext';
import { isPhoneMalfunction } from '../render/isPhoneMalfunction';
import { isPhoneRefusal } from '../render/isPhoneRefusal';
import { getAllPhoneContacts } from './getAllPhoneContacts';
import { setPhoneContact } from './setPhoneContact';

const GROVE = 'bert-laptop';
const TREE = 'svc-lessons.beav.feat-book-a-lesson';
const BERT = 'phone://slack=sandpine/member=bert';
const WORKSPACE = 'phone://slack=sandpine';

// fakes of the real shapes, never live values
const TOKEN = 'fake-slack-bot-token-test';
const MEMBER_ID = 'U0FAKE0001';

/**
 * .what = a mechanic seat; a keyrack with the workspace token on `vault` (or none); a human at the
 *         prompt whose `keyrack set` writes the member id; and a slack that answers `post`
 */
const genScene = async (input: {
  slug: string;
  vault?: string | null;
  isTty?: boolean;
  post?: () => Promise<SdkSlackOutcome<{ ts: string }>>;
}) => {
  const gitRoot = genTempDir({ slug: input.slug });
  const treeDir = join(gitRoot, 'sandpine', '_worktrees', TREE);
  const self = new PhoneSelf({
    serial: '20fa7ac9-4dfc-4cbc-be9f-7685b5672a14',
    treeDir,
    address: new PhoneAddress({ grove: GROVE, tree: TREE, clone: 'mechanic' }),
  });
  const vault = input.vault === undefined ? 'os.secure' : input.vault;
  // the token sits where its vault keeps it: at the reach, or under its scoped name (F24)
  const keys: Parameters<typeof genPhoneKeyrackFake>[0]['keys'] = vault
    ? [
        {
          ...asPhoneKeyAddress({
            key: PHONE_SLACK_KEYS.token,
            reach: WORKSPACE,
            vault,
          }),
          secret: TOKEN,
          vault,
        },
      ]
    : [];
  const keyrack = genPhoneKeyrackFake({ keys });
  const prompts: string[] = [];
  const dels: string[] = [];
  const posts: Parameters<SdkSlack['postMessage']>[0][] = [];
  const logs: string[] = [];
  const context: PhoneContext & { log: (line: string) => void } = {
    ...genPhoneContextOfAdaptersUnused({
      sdkSlack: {
        authTest: async () => {
          throw new MalfunctionError('a contact set must not call auth.test');
        },
        postMessage: async (call) => {
          posts.push(call);
          return input.post
            ? input.post()
            : { kind: 'OK', ts: '1764446400.000001' };
        },
        ...genSdkSlackReplyUnused(),
        ...genSdkSlackLookupUnused(),
      },
    }),
    gitRoot,
    forestDir: join(gitRoot, '.git.forest'),
    groveSelf: GROVE,
    isTty: input.isTty ?? true,
    keyrackGet: keyrack.keyrackGet,
    log: (line) => logs.push(line),
    // the human at keyrack's hidden prompt: the command writes the id where it names
    shxTty: async (command) => {
      prompts.push(command);
      const key = /--key (\S+)/.exec(command)?.[1] ?? '';
      const reach = /--reach (\S+)/.exec(command)?.[1] ?? null;
      const vaultOf = /--vault (\S+)/.exec(command)?.[1] ?? '';
      keys.push({ key, reach, secret: MEMBER_ID, vault: vaultOf });
      return { exitCode: 0 };
    },
    // the keyrack del: removes the key it names, at the reach it names
    shx: async (command) => {
      dels.push(command);
      const key = /--key (\S+)/.exec(command)?.[1] ?? '';
      const reach = /--reach (\S+)/.exec(command)?.[1] ?? null;
      const at = keys.findIndex(
        (one) => one.key === key && one.reach === reach,
      );
      if (at >= 0) keys.splice(at, 1);
      return { stdout: '', stderr: '' };
    },
    sdkClone: {
      getAllClones: async () => [],
      say: async () => {
        throw new MalfunctionError('a contact set must not say to a clone');
      },
    },
    sdkGrove: {
      call: async () => {
        throw new MalfunctionError('a contact set must not cross groves');
      },
    },
  };
  const getBook = async () =>
    (await daoPhoneContacts.getAll({ treeDir, clone: 'mechanic' })).addresses;
  return { treeDir, self, context, prompts, dels, posts, logs, getBook };
};

describe('setPhoneContact via the slack adapter', () => {
  given('[case1] a human at the terminal, and the workspace set up', () => {
    when('[t0] the human grants bert, then grants bert again', () => {
      const result = useThen('bert enters the book once', async () => {
        const scene = await genScene({ slug: 'phone-contact-adapter-case1' });
        const first = await setPhoneContact(
          { mode: 'grant', address: BERT, self: scene.self, isHuman: true },
          scene.context,
        );
        const second = await setPhoneContact(
          { mode: 'grant', address: BERT, self: scene.self, isHuman: true },
          scene.context,
        );
        const view = await getAllPhoneContacts(
          { self: scene.self },
          scene.context,
        );
        return { first, second, scene, view, book: await scene.getBook() };
      });

      then('contacts get lists bert by the app’s own label', () => {
        expect(result.view.reachStateOf).toEqual({
          [BERT]: 'slack dm to bert',
        });
      });

      then(
        'the member id is asked for once, at keyrack’s prompt, on the token’s vault',
        () => {
          expect(result.scene.prompts).toEqual([
            `rhx keyrack set --owner ehmpath --key ${PHONE_SLACK_KEYS.member} --env all --org @all --reach ${BERT} --vault os.secure --mech PERMANENT_VIA_REPLICA`,
          ]);
        },
      );

      then('the guide names what to set before the prompt', () => {
        expect(result.scene.logs[0]).toContain('the slack member id of bert');
      });

      then('a hello lands on bert, signed by the seat', () => {
        expect(result.scene.posts[0]?.channel).toEqual(MEMBER_ID);
        expect(result.scene.posts[0]?.text).toContain(
          'the seat can text you here now, bert',
        );
      });

      then(
        'bert enters the book; a second grant posts no hello and changes naught',
        () => {
          expect(result.first.isChanged).toEqual(true);
          expect(result.second.isChanged).toEqual(false);
          expect(result.book).toEqual([BERT]);
          expect(result.scene.posts).toHaveLength(1);
        },
      );

      then('the secret never shows in what the seat logged', () => {
        expect(result.scene.logs.join('\n')).not.toContain(MEMBER_ID);
        expect(result.scene.logs.join('\n')).not.toContain(TOKEN);
      });
    });

    when('[t1] the human revokes bert', () => {
      const result = useThen('bert leaves the book', async () => {
        const scene = await genScene({
          slug: 'phone-contact-adapter-case1-t1',
        });
        await daoPhoneContacts.set({
          treeDir: scene.treeDir,
          clone: 'mechanic',
          addresses: [BERT],
        });
        const revoked = await setPhoneContact(
          { mode: 'revoke', address: BERT, self: scene.self, isHuman: true },
          scene.context,
        );
        return { revoked, book: await scene.getBook(), posts: scene.posts };
      });

      then('the book is empty, and no hello was sent', () => {
        expect(result.revoked.isChanged).toEqual(true);
        expect(result.book).toEqual([]);
        expect(result.posts).toEqual([]);
      });
    });
  });

  given('[case2][i001] a grant that only a human may make', () => {
    when('[t0] a clone whose tree meter is allowed grants itself bert', () => {
      const result = useThen('the grant is refused', async () => {
        const scene = await genScene({
          slug: 'phone-contact-adapter-case2-t0',
          isTty: false,
        });
        await daoPhoneContactsUses.set({
          treeDir: scene.treeDir,
          state: 'allowed',
        });
        const error = await getError(
          setPhoneContact(
            { mode: 'grant', address: BERT, self: scene.self, isHuman: false },
            scene.context,
          ),
        );
        return { message: error.message, book: await scene.getBook(), scene };
      });

      then(
        'the refusal says a seat can not grant itself a human, whatever the meter',
        () => {
          expect(result.message).toContain(
            `a seat can not grant itself ${BERT}`,
          );
          expect(result.book).toEqual([]);
          expect(result.scene.prompts).toEqual([]);
          expect(result.scene.posts).toEqual([]);
        },
      );
    });
  });

  given('[case3] a grant whose setup is not complete', () => {
    when('[t0] the workspace has no token', () => {
      const result = useThen('the grant is refused', async () => {
        const scene = await genScene({
          slug: 'phone-contact-adapter-case3-t0',
          vault: null,
        });
        const error = await getError(
          setPhoneContact(
            { mode: 'grant', address: BERT, self: scene.self, isHuman: true },
            scene.context,
          ),
        );
        return { message: error.message, scene };
      });

      then('the refusal names the gen command, and asks for no id', () => {
        expect(result.message).toContain(
          `rhx phone.auth gen --reach ${WORKSPACE} --vault <vault>`,
        );
        expect(result.scene.prompts).toEqual([]);
      });
    });

    when('[t1] the hello is refused by slack, then the human reruns', () => {
      const result = useThen('each grant is refused', async () => {
        const scene = await genScene({
          slug: 'phone-contact-adapter-case3-t1',
          post: async () => ({ kind: 'NOT_OK', error: 'channel_not_found' }),
        });
        const error = await getError(
          setPhoneContact(
            { mode: 'grant', address: BERT, self: scene.self, isHuman: true },
            scene.context,
          ),
        );
        await getError(
          setPhoneContact(
            { mode: 'grant', address: BERT, self: scene.self, isHuman: true },
            scene.context,
          ),
        );
        return { message: error.message, book: await scene.getBook(), scene };
      });

      then('bert stays out of the book', () => {
        expect(result.message).toContain(`the hello to ${BERT} was REFUSED`);
        expect(result.book).toEqual([]);
      });

      then('the id is cleared, so the rerun asks for it again', () => {
        expect(result.scene.dels).toEqual([
          `rhx keyrack del --owner ehmpath --key ${PHONE_SLACK_KEYS.member} --env all --org @all --reach ${BERT}`,
          `rhx keyrack del --owner ehmpath --key ${PHONE_SLACK_KEYS.member} --env all --org @all --reach ${BERT}`,
        ]);
        expect(result.scene.prompts).toHaveLength(2);
        expect(result.message).toContain(
          `the id was cleared; a rerun asks for it again: rhx phone.contacts set --address ${BERT}`,
        );
        expect(result.message).toMatchSnapshot();
      });
    });

    when(
      '[t2] the hello is refused for a cause the id is not to blame for',
      () => {
        const result = useThen('each grant is refused', async () => {
          const scene = await genScene({
            slug: 'phone-contact-adapter-case3-t2',
            post: async () => ({ kind: 'NOT_OK', error: 'not_in_channel' }),
          });
          const error = await getError(
            setPhoneContact(
              { mode: 'grant', address: BERT, self: scene.self, isHuman: true },
              scene.context,
            ),
          );
          await getError(
            setPhoneContact(
              { mode: 'grant', address: BERT, self: scene.self, isHuman: true },
              scene.context,
            ),
          );
          return { message: error.message, scene };
        });

        then('the id is kept, so the rerun asks for naught', () => {
          expect(result.scene.dels).toEqual([]);
          expect(result.scene.prompts).toHaveLength(1);
          expect(result.message).toContain(
            `the id is kept, so a rerun will not ask for it: rhx phone.contacts set --address ${BERT}`,
          );
        });
      },
    );
  });

  given('[case3b] a hello that slack faults', () => {
    when(
      '[t0] slack gives no answer to the hello, then the human reruns',
      () => {
        const result = useThen('each grant is a malfunction', async () => {
          const scene = await genScene({
            slug: 'phone-contact-adapter-case3b-t0',
            post: async () => ({ kind: 'TIMEOUT' }),
          });
          const error = await getError(
            setPhoneContact(
              { mode: 'grant', address: BERT, self: scene.self, isHuman: true },
              scene.context,
            ),
          );
          await getError(
            setPhoneContact(
              { mode: 'grant', address: BERT, self: scene.self, isHuman: true },
              scene.context,
            ),
          );
          return { error, book: await scene.getBook(), scene };
        });

        then('it is a malfunction, exit 1, not a refusal', () => {
          expect(isPhoneMalfunction(result.error)).toEqual(true);
          expect(isPhoneRefusal(result.error)).toEqual(false);
        });

        then('it says slack may have the hello, so look before a rerun', () => {
          expect(result.error.message).toContain(
            `the hello to ${BERT} FAULTED`,
          );
          expect(result.error.message).toContain(
            'no answer from slack in 10 s',
          );
          expect(result.error.message).toContain(
            'look in slack before a rerun, since a rerun may post a second hello',
          );
        });

        then(
          'bert stays out of the book, and the id is kept, so no second prompt',
          () => {
            expect(result.book).toEqual([]);
            expect(result.scene.dels).toEqual([]);
            expect(result.scene.prompts).toHaveLength(1);
          },
        );

        then('the render matches the snapshot', () => {
          expect(result.error.message).toMatchSnapshot();
        });
      },
    );

    when('[t1] slack is unreachable for the hello', () => {
      const result = useThen('the grant is a malfunction', async () => {
        const scene = await genScene({
          slug: 'phone-contact-adapter-case3b-t1',
          post: async () => ({
            kind: 'UNREACHABLE',
            reason: 'network: ECONNREFUSED',
          }),
        });
        const error = await getError(
          setPhoneContact(
            { mode: 'grant', address: BERT, self: scene.self, isHuman: true },
            scene.context,
          ),
        );
        return { error, book: await scene.getBook(), scene };
      });

      then(
        'it is a malfunction that says a rerun is safe, and names the rerun',
        () => {
          expect(isPhoneMalfunction(result.error)).toEqual(true);
          expect(result.error.message).toContain(
            'slack unreachable (network: ECONNREFUSED); safe to send again',
          );
          expect(result.error.message).toContain(
            'slack has no hello, so a rerun is safe',
          );
          expect(result.error.message).toContain(
            `the id is kept, so a rerun will not ask for it: rhx phone.contacts set --address ${BERT}`,
          );
          expect(result.book).toEqual([]);
          expect(result.scene.dels).toEqual([]);
        },
      );

      then('the render matches the snapshot', () => {
        expect(result.error.message).toMatchSnapshot();
      });
    });
  });

  given(
    '[case5] a contact in the book whose id is gone from the keyrack',
    () => {
      when(
        '[t0] the human grants bert, the id is deleted, then he grants again',
        () => {
          const result = useThen(
            'the second grant asks for the id again',
            async () => {
              const scene = await genScene({
                slug: 'phone-contact-adapter-case5-t0',
              });
              const first = await setPhoneContact(
                {
                  mode: 'grant',
                  address: BERT,
                  self: scene.self,
                  isHuman: true,
                },
                scene.context,
              );
              await scene.context.shx(
                `rhx keyrack del --owner ehmpath --key ${PHONE_SLACK_KEYS.member} --env all --org @all --reach ${BERT}`,
              );
              const promptsBefore = scene.prompts.length;
              const postsBefore = scene.posts.length;
              const second = await setPhoneContact(
                {
                  mode: 'grant',
                  address: BERT,
                  self: scene.self,
                  isHuman: true,
                },
                scene.context,
              );
              const third = await setPhoneContact(
                {
                  mode: 'grant',
                  address: BERT,
                  self: scene.self,
                  isHuman: true,
                },
                scene.context,
              );
              return {
                first,
                second,
                third,
                promptsOfSecond: scene.prompts.length - promptsBefore,
                postsOfSecond: scene.posts.length - postsBefore,
                scene,
                book: await scene.getBook(),
              };
            },
          );

          then('the second grant prompts for the id, and a hello posts', () => {
            expect(result.promptsOfSecond).toEqual(1);
            expect(result.postsOfSecond).toEqual(1);
            expect(result.scene.posts[1]?.channel).toEqual(MEMBER_ID);
          });

          then(
            'the second grant is changed, and bert stays in the book once',
            () => {
              expect(result.second.isChanged).toEqual(true);
              expect(result.second.contacts).toEqual([BERT]);
              expect(result.book).toEqual([BERT]);
              expect(result.second.checks).toContain(
                `a hello reached ${BERT} ✓ look in slack`,
              );
            },
          );

          then(
            'once the id is back, a third grant is a no-op: no prompt, no hello',
            () => {
              expect(result.third.isChanged).toEqual(false);
              expect(result.scene.prompts).toHaveLength(2);
              expect(result.scene.posts).toHaveLength(2);
            },
          );

          then('the second grant matches the snapshot', () => {
            expect(result.second).toMatchSnapshot();
          });
        },
      );
    },
  );

  given('[case4] a token kept on a vault that refuses a reach', () => {
    when('[t0] the human grants bert', () => {
      const result = useThen('the id goes under a scoped name', async () => {
        const scene = await genScene({
          slug: 'phone-contact-adapter-case4',
          vault: 'aws.params',
        });
        // aws.params keeps the token under its scoped name, PHONE_SLACK_BOT_TOKEN__sandpine (F24)
        await setPhoneContact(
          { mode: 'grant', address: BERT, self: scene.self, isHuman: true },
          scene.context,
        );
        return { prompts: scene.prompts, book: await scene.getBook() };
      });

      then('the keyrack set names the scoped key, with no --reach', () => {
        expect(result.prompts).toEqual([
          `rhx keyrack set --owner ehmpath --key ${PHONE_SLACK_KEYS.member}__sandpine__bert --env all --org @all --vault aws.params --mech PERMANENT_VIA_REPLICA`,
        ]);
        expect(result.book).toEqual([BERT]);
      });
    });
  });
});
