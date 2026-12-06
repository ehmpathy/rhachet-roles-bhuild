import { getError, given, then, useThen, when } from 'test-fns';

import { PHONE_SLACK_KEYS } from '../adapters/slack/PHONE_SLACK_KEYS';
import type { PhoneContext } from '../PhoneContext';
import { getAllPhoneAuthKeyMarks } from './getAllPhoneAuthKeyMarks';

const REACH = 'phone://slack=sandpine';

// a fake of the real shape, never a live value
const TOKEN = 'fake-slack-bot-token-marks';

/**
 * .what = a keyrack whose token reads as the given status at its reach, and absent elsewhere
 * .why = each mark is one status the keyrack can answer; the scene counts each read
 */
const genScene = (input: {
  status: 'granted' | 'locked' | 'absent' | 'blocked';
}) => {
  const reads: { key: string; reach: string | null }[] = [];
  const keyrackGet = (async (call: {
    for: { key: string };
    reach?: string;
    org?: string;
  }) => {
    reads.push({ key: call.for.key, reach: call.reach ?? null });
    // the key is grove-wide (`@all`): a read under any other org finds naught, as keyrack does
    if (call.reach !== REACH || call.org !== '@all')
      return { attempt: { status: 'absent' } };
    if (input.status === 'granted')
      return {
        attempt: {
          status: 'granted',
          grant: { key: { secret: TOKEN }, source: { vault: 'os.secure' } },
        },
      };
    return { attempt: { status: input.status } };
  }) as unknown as PhoneContext['keyrackGet'];
  return { context: { keyrackGet }, reads };
};

const KEYS = [{ key: PHONE_SLACK_KEYS.token, label: 'bot token' }];

describe('getAllPhoneAuthKeyMarks', () => {
  given('[case1] a token the keyrack grants', () => {
    when('[t0] get reads its marks', () => {
      const result = useThen('it reads set, on its vault', async () => {
        const scene = genScene({ status: 'granted' });
        const marks = await getAllPhoneAuthKeyMarks(
          { keys: KEYS, reach: REACH },
          scene.context,
        );
        return { marks };
      });

      then('the token reads set on os.secure', () => {
        expect(result.marks[0]!.found).toEqual({
          mark: 'set',
          vault: 'os.secure',
        });
      });

      then('the secret never leaves the read', () => {
        expect(JSON.stringify(result.marks)).not.toContain(TOKEN);
      });
    });
  });

  given('[case2] a token behind a locked vault', () => {
    when('[t0] get reads its marks', () => {
      const result = useThen('it reads locked, with no unlock', async () => {
        const scene = genScene({ status: 'locked' });
        const marks = await getAllPhoneAuthKeyMarks(
          { keys: KEYS, reach: REACH },
          scene.context,
        );
        return { marks, reads: scene.reads };
      });

      then('the token reads locked, never set nor absent', () => {
        expect(result.marks[0]!.found).toEqual({ mark: 'locked' });
      });

      then('the read only reads: two places, no unlock in its context', () => {
        expect(result.reads).toHaveLength(2);
      });
    });
  });

  given('[case3] a token never set', () => {
    when('[t0] get reads its marks', () => {
      const result = useThen('it reads absent', async () => {
        const scene = genScene({ status: 'absent' });
        const marks = await getAllPhoneAuthKeyMarks(
          { keys: KEYS, reach: REACH },
          scene.context,
        );
        return { marks };
      });

      then('the token reads absent', () => {
        expect(result.marks[0]!.found).toEqual({ mark: 'absent' });
      });
    });
  });

  given('[case4] a token the keyrack blocks', () => {
    when('[t0] get reads its marks', () => {
      then('it refuses with the keyrack status to run', async () => {
        const scene = genScene({ status: 'blocked' });
        const error = await getError(
          getAllPhoneAuthKeyMarks({ keys: KEYS, reach: REACH }, scene.context),
        );
        expect(error.message).toContain('the keyrack refused');
      });
    });
  });
});
