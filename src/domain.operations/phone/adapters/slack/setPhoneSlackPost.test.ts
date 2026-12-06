import { given, then, useThen, when } from 'test-fns';

import type { SdkSlack } from '@src/access/sdks/sdkSlack';
import type { PhoneCredential } from '@src/domain.objects/phone/PhoneCredential';

import { PHONE_SLACK_LIMITS } from './PHONE_SLACK_LIMITS';
import { PhoneSlackAddress } from './PhoneSlackAddress';
import { setPhoneSlackPost } from './setPhoneSlackPost';

const REACH = 'phone://slack=sandpine/member=bert';

// fakes of the real shapes, never live values
const CREDENTIALS: PhoneCredential[] = [
  {
    key: 'PHONE_SLACK_BOT_TOKEN',
    role: 'bearer',
    reach: REACH,
    secret: 'fake-slack-bot-token-test',
  },
  {
    key: 'PHONE_SLACK_MEMBER_ID',
    role: 'target',
    reach: REACH,
    secret: 'U0FAKEBERT1',
  },
];

const ADDRESS = new PhoneSlackAddress({
  workspace: 'sandpine',
  kind: 'member',
  name: 'bert',
});

/**
 * .what = a fake slack sdk that records each post
 * .note = no i/o: the post never leaves the test
 */
const genScene = () => {
  // .note = deliberate mutation: the fake records each call, for the test to read
  const posts: Parameters<SdkSlack['postMessage']>[0][] = [];
  const unused = async (): Promise<never> => {
    throw new Error('the post must not call this');
  };
  const sdk: SdkSlack = {
    authTest: unused,
    postMessage: async (call) => {
      posts.push(call);
      return { kind: 'OK', ts: '1764460999.000999' };
    },
    usersList: unused,
    conversationsList: unused,
    connectionsOpen: unused,
    conversationsHistory: unused,
    openSocket: () => {
      throw new Error('the post must not open a socket');
    },
  };
  return { sdk, posts };
};

describe('setPhoneSlackPost', () => {
  given('[case1] a text whose escape stays within what slack takes', () => {
    when('[t0] the seat posts it', () => {
      const scene = genScene();
      const result = useThen('it settles', async () =>
        setPhoneSlackPost(
          {
            address: ADDRESS,
            what: 'the lesson board is up & ready',
            self: 'phone://grove=reef/tree=lessons/clone=mechanic',
            threadExid: null,
            credentials: CREDENTIALS,
          },
          { sdk: scene.sdk },
        ),
      );

      then('it is DELIVERED with the post id', () => {
        expect(result).toEqual({
          fate: 'DELIVERED',
          exid: '1764460999.000999',
        });
      });

      then('slack got the escaped text, with the seat on its own line', () => {
        expect(scene.posts).toHaveLength(1);
        expect(scene.posts[0]!.text).toEqual(
          'the lesson board is up &amp; ready\n— phone://grove=reef/tree=lessons/clone=mechanic',
        );
      });
    });
  });

  given(
    '[case2] a text under the phone cap whose escape grows past what slack takes',
    () => {
      // 8000 `&` pass the phone's own 8000-char cap, yet escape to 40000 chars, plus the sign line
      const what = '&'.repeat(8000);

      when('[t0] the seat posts it', () => {
        const scene = genScene();
        const result = useThen('it settles', async () =>
          setPhoneSlackPost(
            {
              address: ADDRESS,
              what,
              self: 'phone://grove=reef/tree=lessons/clone=mechanic',
              threadExid: null,
              credentials: CREDENTIALS,
            },
            { sdk: scene.sdk },
          ),
        );

        then('it is REFUSED, before any call to slack', () => {
          expect(result.fate).toEqual('REFUSED');
          expect(scene.posts).toHaveLength(0);
        });

        then('the reason names the cap and the escaped length', () => {
          if (result.fate !== 'REFUSED') throw new Error('expected REFUSED');
          expect(result.reason).toContain(
            `at most ${PHONE_SLACK_LIMITS.postTextCharsMax} chars`,
          );
          expect(result.isIdWrong).toEqual(false);
        });

        then('the fix names the split', () => {
          if (result.fate !== 'REFUSED') throw new Error('expected REFUSED');
          expect(result.fix).toContain('split it into two');
        });
      });
    },
  );
});
