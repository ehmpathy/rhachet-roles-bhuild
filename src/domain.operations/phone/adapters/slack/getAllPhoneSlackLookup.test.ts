import { ConstraintError, MalfunctionError } from 'helpful-errors';
import { getError, given, then, useThen, when } from 'test-fns';

import { genPhoneKeyrackFake } from '@src/.test/utils/genPhoneKeyrackFake';
import type {
  SdkSlack,
  SdkSlackChannel,
  SdkSlackOutcome,
  SdkSlackUser,
} from '@src/access/sdks/sdkSlack';

import type { PhoneLookupEntry } from '../PhoneAdapter';
import { getAllPhoneSlackLookup } from './getAllPhoneSlackLookup';
import { PHONE_SLACK_KEYS } from './PHONE_SLACK_KEYS';

const REACH = 'phone://slack=sandpine';
const TOKEN = 'fake-slack-bot-token-unit';

const asNames = (entries: PhoneLookupEntry[]): string[] =>
  Array.from(entries, (entry) => entry.name);

const asUser = (
  input: Partial<SdkSlackUser> & { name: string },
): SdkSlackUser => ({
  id: `U0FAKE${input.name.toUpperCase()}`,
  realName: '',
  displayName: '',
  isBot: false,
  isDeleted: false,
  ...input,
});

const asChannel = (
  input: Partial<SdkSlackChannel> & { name: string },
): SdkSlackChannel => ({
  id: `C0FAKE${input.name.toUpperCase()}`,
  topic: '',
  purpose: '',
  numMembers: null,
  isMember: false,
  ...input,
});

const USERS: SdkSlackUser[] = [
  asUser({ name: 'bert', realName: 'Bert Rivers', displayName: 'Bertie' }),
  asUser({ name: 'mina', realName: 'Mina Reef' }),
  asUser({ name: 'tidepool', realName: 'Tide Pool', isDeleted: true }),
  asUser({ name: 'driftwood', realName: 'Drift Wood', isBot: true }),
  asUser({ name: 'slackbot', id: 'USLACKBOT', realName: 'Slackbot' }),
];

const CHANNELS: SdkSlackChannel[] = [
  asChannel({
    name: 'releases',
    topic: 'ship notes',
    numMembers: 12,
    isMember: true,
  }),
  asChannel({ name: 'lessons', purpose: 'the lesson board', numMembers: 4 }),
];

type UsersAnswer = SdkSlackOutcome<{
  users: SdkSlackUser[];
  nextCursor: string | null;
}>;
type ChannelsAnswer = SdkSlackOutcome<{
  channels: SdkSlackChannel[];
  nextCursor: string | null;
}>;

/**
 * .what = a context whose fake slack answers each list call from a queue and records each call
 */
const genContext = (input: {
  users?: UsersAnswer[];
  channels?: ChannelsAnswer[];
  hasToken?: boolean;
}) => {
  // .note = deliberate mutation: the fake takes its answers in turn and records each call
  const calls: { method: string; token: string; cursor: string | null }[] = [];
  const users = [...(input.users ?? [])];
  const channels = [...(input.channels ?? [])];
  const sdk: Pick<SdkSlack, 'usersList' | 'conversationsList'> = {
    usersList: async (call) => {
      calls.push({ method: 'users.list', ...call });
      const answer = users.shift();
      if (!answer)
        throw new MalfunctionError('no answer queued for users.list');
      return answer;
    },
    conversationsList: async (call) => {
      calls.push({ method: 'conversations.list', ...call });
      const answer = channels.shift();
      if (!answer)
        throw new MalfunctionError('no answer queued for conversations.list');
      return answer;
    },
  };
  const keyrack = genPhoneKeyrackFake({
    keys:
      input.hasToken === false
        ? []
        : [
            {
              key: PHONE_SLACK_KEYS.token,
              reach: REACH,
              secret: TOKEN,
              vault: 'os.secure',
            },
          ],
  });
  return {
    context: {
      keyrackGet: keyrack.keyrackGet,
      shx: async (): Promise<{ stdout: string; stderr: string }> => {
        throw new MalfunctionError('no shell in a unit test');
      },
      sdk,
    },
    calls,
  };
};

describe('getAllPhoneSlackLookup', () => {
  given(
    '[case1] a workspace with members, a deactivated one, and two bots',
    () => {
      when('[t0] the members are listed with no search', () => {
        const result = useThen('it lists the real members', async () => {
          const scene = genContext({
            users: [{ kind: 'OK', users: USERS, nextCursor: null }],
          });
          const lookup = await getAllPhoneSlackLookup(
            { reach: REACH, kind: 'members', search: null },
            scene.context,
          );
          return { lookup, calls: scene.calls };
        });

        then('it drops the deactivated member and every bot', () => {
          expect(asNames(result.lookup.found)).toEqual(['bert', 'mina']);
          expect(result.lookup.total).toEqual(2);
        });

        then('each member names the handle, the real name, and the id', () => {
          expect(result.lookup.found[0]).toEqual({
            name: 'bert',
            title: 'Bert Rivers',
            id: 'U0FAKEBERT',
            facts: ['display name Bertie'],
            isInviteOwed: false,
            address: 'phone://slack=sandpine/member=bert',
          });
        });

        then(
          'the token goes to slack as the token arg, from the keyrack',
          () => {
            expect(result.calls).toEqual([
              { method: 'users.list', token: TOKEN, cursor: null },
            ]);
          },
        );

        then('the result carries no token', () => {
          expect(JSON.stringify(result.lookup)).not.toContain(TOKEN);
        });

        then('it matches the snapshot', () => {
          expect(result.lookup).toMatchSnapshot();
        });
      });

      when('[t1] a search hits a real name, in another case', () => {
        const result = useThen('it narrows', async () =>
          getAllPhoneSlackLookup(
            { reach: REACH, kind: 'members', search: 'REEF' },
            genContext({
              users: [{ kind: 'OK', users: USERS, nextCursor: null }],
            }).context,
          ),
        );

        then('it keeps the one that matches', () => {
          expect(asNames(result.found)).toEqual(['mina']);
          expect(result.total).toEqual(2);
        });
      });

      when('[t2] a search hits the display name alone', () => {
        const result = useThen('it narrows', async () =>
          getAllPhoneSlackLookup(
            { reach: REACH, kind: 'members', search: 'bertie' },
            genContext({
              users: [{ kind: 'OK', users: USERS, nextCursor: null }],
            }).context,
          ),
        );

        then('it finds bert', () => {
          expect(asNames(result.found)).toEqual(['bert']);
        });
      });

      when('[t3] a search hits no one', () => {
        const result = useThen('it is empty, not an error', async () =>
          getAllPhoneSlackLookup(
            { reach: REACH, kind: 'members', search: 'zed' },
            genContext({
              users: [{ kind: 'OK', users: USERS, nextCursor: null }],
            }).context,
          ),
        );

        then('found is empty and total is kept', () => {
          expect(result.found).toEqual([]);
          expect(result.total).toEqual(2);
        });
      });
    },
  );

  given('[case2] members across two pages', () => {
    when('[t0] the members are listed', () => {
      const result = useThen('it walks both pages', async () => {
        const scene = genContext({
          users: [
            { kind: 'OK', users: [USERS[0]!], nextCursor: 'dXNlcjpVMDYx' },
            { kind: 'OK', users: [USERS[1]!], nextCursor: null },
          ],
        });
        const lookup = await getAllPhoneSlackLookup(
          { reach: REACH, kind: 'members', search: null },
          scene.context,
        );
        return { lookup, calls: scene.calls };
      });

      then('it returns the members of both pages', () => {
        expect(asNames(result.lookup.found)).toEqual(['bert', 'mina']);
      });

      then('the second call carries the cursor of the first', () => {
        expect(Array.from(result.calls, (call) => call.cursor)).toEqual([
          null,
          'dXNlcjpVMDYx',
        ]);
      });
    });
  });

  given('[case3] public channels, one the app is in and one it is not', () => {
    when('[t0] the channels are listed', () => {
      const result = useThen('it lists them', async () =>
        getAllPhoneSlackLookup(
          { reach: REACH, kind: 'channels', search: null },
          genContext({
            channels: [{ kind: 'OK', channels: CHANNELS, nextCursor: null }],
          }).context,
        ),
      );

      then('each names its count, its id, and whether the app is in it', () => {
        expect(result.found).toEqual([
          {
            name: 'lessons',
            title: 'the lesson board',
            id: 'C0FAKELESSONS',
            facts: ['4 members', 'app is not in it: invite it before a send'],
            isInviteOwed: true,
            address: 'phone://slack=sandpine/channel=lessons',
          },
          {
            name: 'releases',
            title: 'ship notes',
            id: 'C0FAKERELEASES',
            facts: ['12 members', 'app is in it'],
            isInviteOwed: false,
            address: 'phone://slack=sandpine/channel=releases',
          },
        ]);
      });
    });

    when('[t1] a search hits a topic', () => {
      const result = useThen('it narrows', async () =>
        getAllPhoneSlackLookup(
          { reach: REACH, kind: 'channels', search: 'SHIP' },
          genContext({
            channels: [{ kind: 'OK', channels: CHANNELS, nextCursor: null }],
          }).context,
        ),
      );

      then('it finds releases', () => {
        expect(asNames(result.found)).toEqual(['releases']);
      });
    });

    when('[t2] a search hits a purpose', () => {
      const result = useThen('it narrows', async () =>
        getAllPhoneSlackLookup(
          { reach: REACH, kind: 'channels', search: 'lesson board' },
          genContext({
            channels: [{ kind: 'OK', channels: CHANNELS, nextCursor: null }],
          }).context,
        ),
      );

      then('it finds lessons', () => {
        expect(asNames(result.found)).toEqual(['lessons']);
      });
    });
  });

  given('[case4] no token in the keyrack', () => {
    when('[t0] the members are listed', () => {
      const result = useThen('it refuses with the gen line', async () => {
        const scene = genContext({ hasToken: false });
        const error = await getError(
          getAllPhoneSlackLookup(
            { reach: REACH, kind: 'members', search: null },
            scene.context,
          ),
        );
        return { error, calls: scene.calls };
      });

      then('it is a refusal, exit 2', () => {
        expect(result.error).toBeInstanceOf(ConstraintError);
      });

      then('it names the phone.auth gen command', () => {
        expect(result.error.message).toContain(
          'rhx phone.auth gen --reach phone://slack=sandpine --vault <vault>',
        );
      });

      then('slack is not called', () => {
        expect(result.calls).toEqual([]);
      });
    });
  });

  given('[case5] slack answers missing_scope', () => {
    when('[t0] the members are listed', () => {
      const result = useThen('it refuses', async () => ({
        error: await getError(
          getAllPhoneSlackLookup(
            { reach: REACH, kind: 'members', search: null },
            genContext({
              users: [{ kind: 'NOT_OK', error: 'missing_scope' }],
            }).context,
          ),
        ),
      }));

      then('it is a refusal that names users:read and the reinstall', () => {
        expect(result.error).toBeInstanceOf(ConstraintError);
        expect(result.error.message).toContain('add users:read');
        expect(result.error.message).toContain('reinstall the app');
        expect(result.error.message).not.toContain(TOKEN);
      });
    });

    when('[t1] the channels are listed', () => {
      const result = useThen('it refuses', async () => ({
        error: await getError(
          getAllPhoneSlackLookup(
            { reach: REACH, kind: 'channels', search: null },
            genContext({
              channels: [{ kind: 'NOT_OK', error: 'missing_scope' }],
            }).context,
          ),
        ),
      }));

      then('it names channels:read', () => {
        expect(result.error.message).toContain('add channels:read');
      });
    });
  });

  given('[case6] slack asks for a pause', () => {
    when('[t0] the members are listed', () => {
      const result = useThen('it is a malfunction', async () => ({
        error: await getError(
          getAllPhoneSlackLookup(
            { reach: REACH, kind: 'members', search: null },
            genContext({
              users: [{ kind: 'LIMITED', retryAfterS: 7 }],
            }).context,
          ),
        ),
      }));

      then('it is a malfunction, exit 1, with the wait and the rerun', () => {
        expect(result.error).toBeInstanceOf(MalfunctionError);
        expect(result.error.message).toContain('wait 7 s, then rerun');
        expect(result.error.message).toContain(
          'rhx phone.contacts get --reach phone://slack=sandpine --members',
        );
      });
    });
  });
});
