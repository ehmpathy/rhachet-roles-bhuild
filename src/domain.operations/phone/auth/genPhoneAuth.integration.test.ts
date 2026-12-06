import { MalfunctionError } from 'helpful-errors';
import { genTempDir, getError, given, then, useThen, when } from 'test-fns';

import { genPhoneContextOfAdaptersUnused } from '@src/.test/utils/genPhoneContextOfAdaptersUnused';
import { genPhoneKeyrackFake } from '@src/.test/utils/genPhoneKeyrackFake';
import { genSdkSlackLookupUnused } from '@src/.test/utils/genSdkSlackLookupUnused';
import { genSdkSlackReplyUnused } from '@src/.test/utils/genSdkSlackReplyUnused';
import type { SdkSlackOutcome } from '@src/access/sdks/sdkSlack';

import { PHONE_SLACK_KEYS } from '../adapters/slack/PHONE_SLACK_KEYS';
import type { PhoneContext } from '../PhoneContext';
import { asPhoneAuthOutput } from '../render/asPhoneAuthOutput';
import { delPhoneAuth } from './delPhoneAuth';
import { genPhoneAuth } from './genPhoneAuth';

const WORKSPACE = 'phone://slack=sandpine';

// a fake of the real shape, never a live value
const TOKEN = 'fake-slack-bot-token-test';

/**
 * .what = a keyrack with no phone keys, a human at keyrack's prompt who pastes the token, and a
 *         slack whose auth.test answers `authTest`
 */
const genScene = (input: {
  slug: string;
  isTty?: boolean;
  setExitCode?: number;
  vaultAnswer?: string;
  authTest?: () => Promise<SdkSlackOutcome<{ team: string; url: string }>>;
  connectionsOpen?: () => Promise<SdkSlackOutcome<{ url: string }>>;
}) => {
  const gitRoot = genTempDir({ slug: input.slug });
  const keys: Parameters<typeof genPhoneKeyrackFake>[0]['keys'] = [];
  const keyrack = genPhoneKeyrackFake({ keys });
  const prompts: string[] = [];
  const shells: string[] = [];
  const logs: string[] = [];
  const asks: string[] = [];
  const context: PhoneContext & { log: (line: string) => void } = {
    ...genPhoneContextOfAdaptersUnused({
      sdkSlack: {
        authTest:
          input.authTest ??
          (async () => ({
            kind: 'OK',
            team: 'sandpine',
            url: 'https://sandpine.slack.com/',
          })),
        postMessage: async () => {
          throw new MalfunctionError('phone.auth must not post');
        },
        ...genSdkSlackReplyUnused(),
        ...genSdkSlackLookupUnused(),
        // the app token proves by the socket url it opens
        connectionsOpen:
          input.connectionsOpen ??
          (async () => ({
            kind: 'OK',
            url: 'wss://wss-primary.slack.com/link/?ticket=fake',
          })),
      },
    }),
    gitRoot,
    forestDir: `${gitRoot}/.git.forest`,
    groveSelf: 'bert-laptop',
    isTty: input.isTty ?? true,
    keyrackGet: keyrack.keyrackGet,
    log: (line) => logs.push(line),
    shxTty: async (command) => {
      prompts.push(command);
      if (input.setExitCode) return { exitCode: input.setExitCode };
      const key = /--key (\S+)/.exec(command)?.[1] ?? '';
      const reach = /--reach (\S+)/.exec(command)?.[1] ?? null;
      const vault = /--vault (\S+)/.exec(command)?.[1] ?? '';
      keys.push({ key, reach, secret: TOKEN, vault });
      return { exitCode: 0 };
    },
    // the human at the vault ask: types the answer the scene names
    ttyAsk: async ({ question }) => {
      asks.push(question);
      return { answer: input.vaultAnswer ?? '' };
    },
    // the keyrack del: removes the key it names
    shx: async (command) => {
      shells.push(command);
      const key = /--key (\S+)/.exec(command)?.[1] ?? '';
      const at = keys.findIndex((one) => one.key === key);
      if (at >= 0) keys.splice(at, 1);
      return { stdout: '', stderr: '' };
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
    shells,
    logs,
    asks,
  };
};

describe('genPhoneAuth', () => {
  given('[case1] a human at the terminal, and a workspace with no keys', () => {
    when('[t0] the human runs gen twice, then del', () => {
      const result = useThen(
        'the token is set once, proven, then removed',
        async () => {
          const scene = genScene({ slug: 'phone-auth-case1' });
          const first = await genPhoneAuth(
            {
              reach: WORKSPACE,
              vault: 'os.secure',
            },
            scene.context,
          );
          const second = await genPhoneAuth(
            {
              reach: WORKSPACE,
              vault: 'os.secure',
            },
            scene.context,
          );
          const removed = await delPhoneAuth(
            { reach: WORKSPACE },
            scene.context,
          );
          const again = await delPhoneAuth({ reach: WORKSPACE }, scene.context);
          return { first, second, removed, again, scene };
        },
      );

      then('gen and del each report the adapter of the root proven', () => {
        expect(result.first.adapter).toEqual('slack');
        expect(result.second.adapter).toEqual('slack');
        expect(result.removed.adapter).toEqual('slack');
      });

      then(
        'the bot token and the app token are each asked for once, at keyrack’s prompt, at its reach',
        () => {
          expect(result.scene.prompts).toEqual([
            `rhx keyrack set --owner ehmpath --key ${PHONE_SLACK_KEYS.token} --env all --org @all --reach ${WORKSPACE} --vault os.secure --mech PERMANENT_VIA_REPLICA`,
            `rhx keyrack set --owner ehmpath --key ${PHONE_SLACK_KEYS.app} --env all --org @all --reach ${WORKSPACE} --vault os.secure --mech PERMANENT_VIA_REPLICA`,
          ]);
          expect(result.first.keys[0]?.isNew).toEqual(true);
          expect(result.first.keys[1]?.isNew).toEqual(true);
          expect(result.second.keys[0]?.isNew).toEqual(false);
          expect(result.second.keys[1]?.isNew).toEqual(false);
        },
      );

      then(
        'the proof names the workspace, and that the app token opens a socket',
        () => {
          expect(result.first.proof).toEqual(
            'workspace sandpine (https://sandpine.slack.com/); the app token opens a socket',
          );
        },
      );

      then('the guide names the app-level token step', () => {
        const guide = result.scene.logs.join('\n');
        expect(guide).toContain('app-level token with scope connections:write');
        expect(guide).toContain('basic information → app-level tokens');
      });

      then('the guide shows the app manifest link before the prompt', () => {
        expect(result.scene.logs.join('\n')).toContain('api.slack.com/apps');
      });

      then('del removes the key; a second del is a no-op', () => {
        expect(result.removed.keys.map((one) => one.isRemoved)).toEqual([
          true,
          true,
        ]);
        expect(result.again.keys.map((one) => one.isRemoved)).toEqual([
          false,
          false,
        ]);
        expect(result.scene.shells).toEqual([
          `rhx keyrack del --owner ehmpath --key ${PHONE_SLACK_KEYS.token} --env all --org @all --reach ${WORKSPACE}`,
          `rhx keyrack del --owner ehmpath --key ${PHONE_SLACK_KEYS.app} --env all --org @all --reach ${WORKSPACE}`,
        ]);
      });

      then('no output or log carries the secret', () => {
        const text = [
          ...result.scene.logs,
          asPhoneAuthOutput({ verb: 'gen', ...result.first }),
          asPhoneAuthOutput({ verb: 'del', ...result.removed }),
        ].join('\n');
        expect(text).not.toContain(TOKEN);
      });

      then('the outputs read well', () => {
        expect(
          asPhoneAuthOutput({ verb: 'gen', ...result.first }),
        ).toMatchSnapshot();
        expect(
          asPhoneAuthOutput({ verb: 'del', ...result.removed }),
        ).toMatchSnapshot();
      });
    });
  });

  given('[case2] a gen that can not proceed', () => {
    when('[t0] no human is at the terminal', () => {
      const result = useThen('it is refused', async () => {
        const scene = genScene({ slug: 'phone-auth-case2-t0', isTty: false });
        const error = await getError(
          genPhoneAuth(
            {
              reach: WORKSPACE,
              vault: 'os.secure',
            },
            scene.context,
          ),
        );
        return { message: error.message, prompts: scene.prompts };
      });

      then('the refusal says a human must run it, and no prompt opened', () => {
        expect(result.message).toContain('needs a human at the terminal');
        expect(result.prompts).toEqual([]);
      });

      then('the refusal names the direct keyrack set, one per vault', () => {
        expect(result.message).toContain(
          `rhx keyrack set --owner ehmpath --key ${PHONE_SLACK_KEYS.token}__sandpine --env all --org @all --vault aws.params --mech PERMANENT_VIA_REPLICA`,
        );
        expect(result.message).toContain(
          `rhx keyrack set --owner ehmpath --key ${PHONE_SLACK_KEYS.token} --env all --org @all --reach ${WORKSPACE} --vault os.secure --mech PERMANENT_VIA_REPLICA`,
        );
        expect(result.message).toMatchSnapshot();
      });
    });

    when('[t1] no vault is named, and the human answers no vault', () => {
      const result = useThen('it is refused', async () => {
        const scene = genScene({
          slug: 'phone-auth-case2-t1',
          vaultAnswer: 'os.vault',
        });
        const error = await getError(
          genPhoneAuth({ reach: WORKSPACE, vault: null }, scene.context),
        );
        return { message: error.message, scene };
      });

      then('the human was asked once, after each vault was named', () => {
        expect(result.scene.asks).toHaveLength(1);
        const guide = result.scene.logs.join('\n');
        expect(guide).toContain('on a grove in the camp, pick aws.params');
        expect(guide).toContain('os.secure');
      });

      then('the refusal names the answer and lists each vault', () => {
        expect(result.message).toContain(
          '"os.vault" is not a vault the phone can use',
        );
        expect(result.message).toContain('aws.params');
        expect(result.message).toMatchSnapshot();
        expect(result.scene.prompts).toEqual([]);
      });
    });

    when('[t1b] no vault is named, and the human picks one at the ask', () => {
      const result = useThen('the key goes to the vault picked', async () => {
        const scene = genScene({
          slug: 'phone-auth-case2-t1b',
          vaultAnswer: '1',
        });
        await genPhoneAuth({ reach: WORKSPACE, vault: null }, scene.context);
        return { scene };
      });

      then('the keyrack set names the vault the human picked', () => {
        expect(result.scene.asks).toHaveLength(1);
        expect(result.scene.prompts).toEqual([
          `rhx keyrack set --owner ehmpath --key ${PHONE_SLACK_KEYS.token} --env all --org @all --reach ${WORKSPACE} --vault os.secure --mech PERMANENT_VIA_REPLICA`,
          `rhx keyrack set --owner ehmpath --key ${PHONE_SLACK_KEYS.app} --env all --org @all --reach ${WORKSPACE} --vault os.secure --mech PERMANENT_VIA_REPLICA`,
        ]);
      });

      then('the ask reads well', () => {
        expect(result.scene.logs.slice(0, 6).join('\n')).toMatchSnapshot();
      });
    });

    when('[t2] a contact address is passed as the reach', () => {
      const result = useThen('it is refused', async () => {
        const scene = genScene({ slug: 'phone-auth-case2-t2' });
        const error = await getError(
          genPhoneAuth(
            {
              reach: `${WORKSPACE}/member=bert`,
              vault: 'os.secure',
            },
            scene.context,
          ),
        );
        return { message: error.message };
      });

      then('the refusal points at phone.contacts set', () => {
        expect(result.message).toContain('rhx phone.contacts set --address');
        expect(result.message).toMatchSnapshot();
      });
    });

    when('[t3] slack refuses the token', () => {
      const result = useThen('it is refused', async () => {
        const scene = genScene({
          slug: 'phone-auth-case2-t3',
          authTest: async () => ({ kind: 'NOT_OK', error: 'invalid_auth' }),
        });
        const error = await getError(
          genPhoneAuth(
            {
              reach: WORKSPACE,
              vault: 'os.secure',
            },
            scene.context,
          ),
        );
        return { message: error.message };
      });

      then('the refusal names the command that sets the token anew', () => {
        expect(result.message).toContain('a wrong key? set it anew');
        expect(result.message).toContain(
          `rhx keyrack set --owner ehmpath --key ${PHONE_SLACK_KEYS.token} --env all --org @all --reach ${WORKSPACE} --vault os.secure --mech PERMANENT_VIA_REPLICA`,
        );
        expect(result.message).toMatchSnapshot();
      });
    });

    when('[t3b] the proof hits a defect, not a refusal', () => {
      const result = useThen('the defect is thrown whole', async () => {
        const scene = genScene({
          slug: 'phone-auth-case2-t3b',
          authTest: async () => {
            throw new TypeError('cannot read the team of undefined');
          },
        });
        const error = await getError(
          genPhoneAuth(
            {
              reach: WORKSPACE,
              vault: 'os.secure',
            },
            scene.context,
          ),
        );
        return { error };
      });

      then('it keeps its class and words, never a "keys did not work"', () => {
        expect(result.error).toBeInstanceOf(TypeError);
        expect(result.error.message).toEqual(
          'cannot read the team of undefined',
        );
      });
    });

    when('[t4] the camp vault is named', () => {
      const result = useThen(
        'the token goes under its scoped name',
        async () => {
          const scene = genScene({ slug: 'phone-auth-case2-t4' });
          await genPhoneAuth(
            {
              reach: WORKSPACE,
              vault: 'aws.params',
            },
            scene.context,
          );
          return { prompts: scene.prompts };
        },
      );

      then('the keyrack set names the scoped key, with no --reach', () => {
        expect(result.prompts).toEqual([
          `rhx keyrack set --owner ehmpath --key ${PHONE_SLACK_KEYS.token}__sandpine --env all --org @all --vault aws.params --mech PERMANENT_VIA_REPLICA`,
          `rhx keyrack set --owner ehmpath --key ${PHONE_SLACK_KEYS.app}__sandpine --env all --org @all --vault aws.params --mech PERMANENT_VIA_REPLICA`,
        ]);
      });
    });

    when(
      '[t5] the keyrack set exits 2, as on a host with no keyrack yet',
      () => {
        const result = useThen('it is refused after the prompt', async () => {
          const scene = genScene({
            slug: 'phone-auth-case2-t5',
            setExitCode: 2,
          });
          const error = await getError(
            genPhoneAuth(
              {
                reach: WORKSPACE,
                vault: 'os.secure',
              },
              scene.context,
            ),
          );
          return { error };
        });

        then('the refusal names the keyrack init before a rerun', () => {
          expect(result.error.message).toContain('exited 2');
          expect(result.error.message).toContain(
            'a host with no keyrack yet? a human, once per host: rhx keyrack init --owner ehmpath',
          );
          expect(result.error.message).toMatchSnapshot();
        });
      },
    );
  });

  given('[case3] a del with no human at the terminal', () => {
    when('[t0] a clone runs del', () => {
      const result = useThen('it is refused', async () => {
        const scene = genScene({ slug: 'phone-auth-case3-t0', isTty: false });
        const error = await getError(
          delPhoneAuth({ reach: WORKSPACE }, scene.context),
        );
        return { message: error.message, shells: scene.shells };
      });

      then('the refusal says only a human removes a key', () => {
        expect(result.message).toContain(
          'phone.auth del needs a human at the terminal',
        );
        expect(result.message).toContain(
          `a human runs, in a terminal: rhx phone.auth del --reach ${WORKSPACE}`,
        );
      });

      then('no keyrack del ran', () => {
        expect(result.shells).toEqual([]);
      });
    });
  });
});
