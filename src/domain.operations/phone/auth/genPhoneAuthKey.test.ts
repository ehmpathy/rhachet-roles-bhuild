import { getError, given, then, useThen, when } from 'test-fns';

import { asErrorCode } from '@src/infra/errors/asErrorCode';

import { PHONE_SLACK_KEYS } from '../adapters/slack/PHONE_SLACK_KEYS';
import type { PhoneContext } from '../PhoneContext';
import { genPhoneAuthKey } from './genPhoneAuthKey';

const REACH = 'phone://slack=sandpine';

// a fake of the real shape, never a live value
const TOKEN = 'fake-slack-bot-token-locked';

/**
 * .what = a keyrack that has the token, locked until an unlock runs; the unlock works, fails,
 *         or exits 0 yet leaves the key locked
 */
const genScene = (input: {
  unlock: 'works' | 'fails' | 'exits-0-still-locked' | 'spawn-absent';
}) => {
  const shells: string[] = [];
  const isLocked = { now: true };
  const reads: { org: string | null }[] = [];
  const keyrackGet = (async (call: { reach?: string; org?: string }) => {
    reads.push({ org: call.org ?? null });
    // the key is grove-wide (`@all`): a read under any other org finds naught, as keyrack does
    if (call.reach !== REACH || call.org !== '@all')
      return { attempt: { status: 'absent' } };
    if (isLocked.now) return { attempt: { status: 'locked' } };
    return {
      attempt: {
        status: 'granted',
        grant: { key: { secret: TOKEN }, source: { vault: 'os.secure' } },
      },
    };
  }) as unknown as PhoneContext['keyrackGet'];
  const shx: PhoneContext['shx'] = async (command) => {
    shells.push(command);
    if (input.unlock === 'fails')
      throw new Error('keyrack unlock: the vault is out of reach');
    if (input.unlock === 'spawn-absent')
      throw Object.assign(new Error('spawn rhx ENOENT'), { code: 'ENOENT' });
    if (input.unlock === 'works') isLocked.now = false;
    return { stdout: '', stderr: '' };
  };
  const logs: string[] = [];
  const log = (line: string) => logs.push(line);
  return { context: { keyrackGet, shx, log }, shells, logs, reads };
};

describe('genPhoneAuthKey', () => {
  given('[case1] the keys are set, but the keyrack is locked', () => {
    when('[t0] the auto-unlock works', () => {
      const result = useThen('the key is read after one unlock', async () => {
        const scene = genScene({ unlock: 'works' });
        const found = await genPhoneAuthKey(
          { key: PHONE_SLACK_KEYS.token, reach: REACH },
          scene.context,
        );
        return { found, scene };
      });

      then('it returns the key and its vault', () => {
        expect(result.found).toEqual({ secret: TOKEN, vault: 'os.secure' });
      });

      then(
        'every read asks the grove-wide org, so an aws.params key reads as the grove itself',
        () => {
          expect(result.scene.reads.length).toBeGreaterThan(0);
          expect(
            result.scene.reads.every((read) => read.org === '@all'),
          ).toEqual(true);
        },
      );

      then('it ran one unlock, for that key at that reach', () => {
        expect(result.scene.shells).toEqual([
          `rhx keyrack unlock --owner ehmpath --env all --org @all --key ${PHONE_SLACK_KEYS.token} --reach ${REACH}`,
        ]);
      });

      then(
        'it says one unlock line, so the human sees why the send paused',
        () => {
          expect(result.scene.logs).toEqual(['🔓 unlocked keyrack']);
        },
      );
    });

    when('[t1] the auto-unlock fails', () => {
      const result = useThen('it is refused', async () => {
        const scene = genScene({ unlock: 'fails' });
        const error = await getError(
          genPhoneAuthKey(
            { key: PHONE_SLACK_KEYS.token, reach: REACH },
            scene.context,
          ),
        );
        return { error };
      });

      then(
        'the refusal keeps keyrack’s words and names the unlock to run',
        () => {
          expect(result.error.message).toContain(
            'the keyrack read the key as locked, and the unlock did not grant it',
          );
          expect(result.error.message).toContain('the vault is out of reach');
          expect(result.error.message).toContain(
            `a human runs: rhx keyrack unlock --owner ehmpath --env all --org @all --key ${PHONE_SLACK_KEYS.token} --reach ${REACH}`,
          );
        },
      );

      then('no secret is in the refusal', () => {
        expect(result.error.message).not.toContain(TOKEN);
      });

      then('the refusal matches the snapshot', () => {
        expect(result.error.message).toMatchSnapshot();
      });
    });

    when('[t2] the unlock exits 0, yet the key still reads locked', () => {
      const result = useThen('it is refused', async () => {
        const scene = genScene({ unlock: 'exits-0-still-locked' });
        const error = await getError(
          genPhoneAuthKey(
            { key: PHONE_SLACK_KEYS.token, reach: REACH },
            scene.context,
          ),
        );
        return { error };
      });

      then('the refusal says what the second read saw', () => {
        expect(result.error.message).toContain(
          'the unlock exited 0, yet the key reads locked',
        );
      });

      then('the refusal matches the snapshot', () => {
        expect(result.error.message).toMatchSnapshot();
      });
    });

    when('[t3] the unlock can not even start: rhx is absent', () => {
      const result = useThen('it throws', async () => {
        const scene = genScene({ unlock: 'spawn-absent' });
        const error = await getError(
          genPhoneAuthKey(
            { key: PHONE_SLACK_KEYS.token, reach: REACH },
            scene.context,
          ),
        );
        return { error };
      });

      then(
        'the system fault is thrown whole, never as a refusal to rerun',
        () => {
          expect(result.error.message).toEqual('spawn rhx ENOENT');
          expect(asErrorCode({ error: result.error })).toEqual('ENOENT');
        },
      );
    });
  });
});
