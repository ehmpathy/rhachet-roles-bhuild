import { MalfunctionError } from 'helpful-errors';
import { genTempDir, getError, given, then, useThen, when } from 'test-fns';

import { genPhoneContextOfAdaptersUnused } from '@src/.test/utils/genPhoneContextOfAdaptersUnused';
import { genPhoneKeyrackFake } from '@src/.test/utils/genPhoneKeyrackFake';
import { genSdkSlackLookupUnused } from '@src/.test/utils/genSdkSlackLookupUnused';
import { genSdkSlackReplyUnused } from '@src/.test/utils/genSdkSlackReplyUnused';

import { PHONE_SLACK_KEYS } from '../adapters/slack/PHONE_SLACK_KEYS';
import type { PhoneContext } from '../PhoneContext';
import { asPhoneAuthOutput } from '../render/asPhoneAuthOutput';
import { setPhoneAuth } from './setPhoneAuth';

const WORKSPACE = 'phone://slack=sandpine';

// fakes of the real shape, never live values
const TOKEN_OLD = 'fake-slack-bot-token-old';
const TOKEN_NEW = 'fake-slack-bot-token-new';

/**
 * .what = a keyrack that may already have the token, a human at keyrack's prompt who pastes the
 *         new token over it, and a slack whose auth.test accepts only `tokenGood`
 */
const genScene = (input: {
  slug: string;
  isTty?: boolean;
  tokenSet: string | null;
  tokenGood: string;
}) => {
  const gitRoot = genTempDir({ slug: input.slug });
  const keys: Parameters<typeof genPhoneKeyrackFake>[0]['keys'] =
    input.tokenSet === null
      ? []
      : [
          {
            key: PHONE_SLACK_KEYS.token,
            reach: WORKSPACE,
            secret: input.tokenSet,
            vault: 'os.daemon',
          },
          // the app token is set too, so the proof of the pair can run
          {
            key: PHONE_SLACK_KEYS.app,
            reach: WORKSPACE,
            secret: 'xapp-fake-0000000000-test',
            vault: 'os.daemon',
          },
        ];
  const keyrack = genPhoneKeyrackFake({ keys });
  const prompts: string[] = [];
  const proofs: string[] = [];
  const logs: string[] = [];
  const context: PhoneContext & { log: (line: string) => void } = {
    ...genPhoneContextOfAdaptersUnused({
      sdkSlack: {
        authTest: async ({ token }) => {
          proofs.push(token);
          if (token !== input.tokenGood)
            return { kind: 'NOT_OK', error: 'invalid_auth' };
          return {
            kind: 'OK',
            team: 'sandpine',
            url: 'https://sandpine.slack.com/',
          };
        },
        postMessage: async () => {
          throw new MalfunctionError('phone.auth must not post');
        },
        ...genSdkSlackReplyUnused(),
        // the app token proves by the socket url it opens
        connectionsOpen: async () => ({
          kind: 'OK',
          url: 'wss://wss-primary.slack.com/link/?ticket=fake',
        }),
        ...genSdkSlackLookupUnused(),
      },
    }),
    gitRoot,
    forestDir: `${gitRoot}/.git.forest`,
    groveSelf: 'bert-laptop',
    isTty: input.isTty ?? true,
    keyrackGet: keyrack.keyrackGet,
    log: (line) => logs.push(line),
    // keyrack's hidden prompt: the human pastes the new token over the key it names
    shxTty: async (command) => {
      prompts.push(command);
      const key = /--key (\S+)/.exec(command)?.[1] ?? '';
      const vault = /--vault (\S+)/.exec(command)?.[1] ?? '';
      const at = keys.findIndex((one) => one.key === key);
      if (at >= 0) keys.splice(at, 1);
      keys.push({ key, reach: WORKSPACE, secret: TOKEN_NEW, vault });
      return { exitCode: 0 };
    },
    shx: async () => {
      throw new MalfunctionError('phone.auth set must not run a plain shell');
    },
    sdkClone: {
      getAllClones: async () => [],
      say: async () => {
        throw new MalfunctionError('phone.auth must not say to a clone');
      },
    },
    sdkGrove: {
      call: async () => {
        throw new MalfunctionError('phone.auth must not cross groves');
      },
    },
  };
  return {
    context,
    prompts,
    proofs,
    logs,
  };
};

describe('setPhoneAuth', () => {
  given('[case1] a workspace whose token was rotated in slack', () => {
    when('[t0] the human runs set for the token', () => {
      const result = useThen(
        'the token is overwritten, then proven',
        async () => {
          const scene = genScene({
            slug: 'phone-auth-set-case1',
            tokenSet: TOKEN_OLD,
            tokenGood: TOKEN_NEW,
          });
          const outcome = await setPhoneAuth(
            {
              reach: WORKSPACE,
              key: PHONE_SLACK_KEYS.token,
            },
            scene.context,
          );
          return { outcome, scene };
        },
      );

      then('one prompt opens, on the vault that already had the key', () => {
        expect(result.scene.prompts).toHaveLength(1);
        expect(result.scene.prompts[0]).toContain(
          `--key ${PHONE_SLACK_KEYS.token}`,
        );
        expect(result.scene.prompts[0]).toContain('--vault os.daemon');
        expect(result.outcome.key.vault).toEqual('os.daemon');
      });

      then('the proof runs on the new token', () => {
        expect(result.scene.proofs).toEqual([TOKEN_NEW]);
        expect(result.outcome.proof).toContain('sandpine');
      });

      then('the adapter of the root proven is reported', () => {
        expect(result.outcome.adapter).toEqual('slack');
      });

      then('no output or log carries a secret', () => {
        const said = [
          asPhoneAuthOutput({ verb: 'set', ...result.outcome }),
          ...result.scene.logs,
          ...result.scene.prompts,
        ].join('\n');
        expect(said).not.toContain(TOKEN_OLD);
        expect(said).not.toContain(TOKEN_NEW);
      });

      then('the output reads well', () => {
        expect(
          asPhoneAuthOutput({ verb: 'set', ...result.outcome }),
        ).toMatchSnapshot();
      });
    });
  });

  given('[case2] a set that can not proceed', () => {
    when('[t0] no human is at the terminal', () => {
      const result = useThen('it is refused', async () => {
        const scene = genScene({
          slug: 'phone-auth-set-case2-t0',
          isTty: false,
          tokenSet: TOKEN_OLD,
          tokenGood: TOKEN_NEW,
        });
        const error = await getError(
          setPhoneAuth(
            {
              reach: WORKSPACE,
              key: PHONE_SLACK_KEYS.token,
            },
            scene.context,
          ),
        );
        return { error, scene };
      });

      then('the refusal says a human must run it, and no prompt opened', () => {
        expect(result.error.message).toContain('needs a human at the terminal');
        expect(result.scene.prompts).toHaveLength(0);
      });

      then('the refusal a human reads matches the snapshot', () => {
        expect(result.error.message).toMatchSnapshot();
      });
    });

    when('[t1] the key is not set yet', () => {
      const result = useThen('it is refused', async () => {
        const scene = genScene({
          slug: 'phone-auth-set-case2-t1',
          tokenSet: null,
          tokenGood: TOKEN_NEW,
        });
        const error = await getError(
          setPhoneAuth(
            {
              reach: WORKSPACE,
              key: PHONE_SLACK_KEYS.token,
            },
            scene.context,
          ),
        );
        return { error, scene };
      });

      then('the refusal names gen, and no prompt opened', () => {
        expect(result.error.message).toContain('naught to overwrite');
        expect(result.error.message).toContain(
          `rhx phone.auth gen --reach ${WORKSPACE} --vault <vault>`,
        );
        expect(result.scene.prompts).toHaveLength(0);
      });

      then('the refusal a human reads matches the snapshot', () => {
        expect(result.error.message).toMatchSnapshot();
      });
    });

    when('[t2] the key is not one the workspace needs', () => {
      const result = useThen('it is refused', async () => {
        const scene = genScene({
          slug: 'phone-auth-set-case2-t2',
          tokenSet: TOKEN_OLD,
          tokenGood: TOKEN_NEW,
        });
        const error = await getError(
          setPhoneAuth(
            {
              reach: WORKSPACE,
              key: 'PHONE_SLACK_TYPO',
            },
            scene.context,
          ),
        );
        return { error, scene };
      });

      then('the refusal lists the keys it does need', () => {
        expect(result.error.message).toContain('is not a key of');
        expect(result.error.message).toContain(PHONE_SLACK_KEYS.token);
        expect(result.scene.prompts).toHaveLength(0);
      });

      then('the refusal a human reads matches the snapshot', () => {
        expect(result.error.message).toMatchSnapshot();
      });
    });

    when('[t3] slack refuses the new token too', () => {
      const result = useThen('it is refused after the prompt', async () => {
        const scene = genScene({
          slug: 'phone-auth-set-case2-t3',
          tokenSet: TOKEN_OLD,
          tokenGood: 'fake-slack-bot-token-other',
        });
        const error = await getError(
          setPhoneAuth(
            {
              reach: WORKSPACE,
              key: PHONE_SLACK_KEYS.token,
            },
            scene.context,
          ),
        );
        return { error, scene };
      });

      then('the refusal names set again, to paste a right one', () => {
        expect(result.scene.prompts).toHaveLength(1);
        expect(result.error.message).toContain(
          `rhx phone.auth set --reach ${WORKSPACE} --key ${PHONE_SLACK_KEYS.token}`,
        );
        expect(result.error.message).toMatchSnapshot();
      });
    });
  });
});
