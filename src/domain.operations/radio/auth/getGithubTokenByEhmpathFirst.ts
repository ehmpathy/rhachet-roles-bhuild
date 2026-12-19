import type { keyrack } from 'rhachet/keyrack';

import { AMBIENT_READ_GH_LOGIN } from './AMBIENT_READ_GH_LOGIN';
import type { AuthSource } from './AuthSource';
import { asEhmpathFirstMissError } from './asEhmpathFirstMissError';
import { asGhEnvTokenName } from './asGhEnvTokenName';
import { genAuthFromKeyrack } from './genAuthFromKeyrack';
import { getAmbientIdentity } from './getAmbientIdentity';
import { getAmbientReadOrNone } from './getAmbientReadOrNone';
import { getEhmpathTokenByViaOrMisses } from './getEhmpathTokenByViaOrMisses';
import { isAmbientReadAllowed } from './isAmbientReadAllowed';
import {
  KEYRACK_EHMPATH_COORDINATE,
  KEYRACK_EHMPATH_ORG_PINNED,
} from './KEYRACK_EHMPATH_COORDINATE';

/**
 * .what = the keyrack org of the test-env path: null, so the slug follows the cwd repo's keyrack.yml
 * .why = a test env with no stub gh keeps the keyrack default it always had, byte for byte (F17)
 */
const KEYRACK_ORG_TEST_ENV = null;

/**
 * .what = the github auth a radio send uses when no --auth is given: coalesce(as-ehmpath, as-human)
 * .why = most callers of these tools are ehmpaths, so every box tries the robot first; only where
 *        no ehmpath token is found does the send fall to the human at the box (S3)
 *
 * .note = the cascade, the same on every box:
 *   1. as-ehmpath = coalesce(as-ehmpath-via-keyrack, as-ehmpath-via-ambient)
 *   2. as-human   = the stored gh login, only where the git email is not ehmpath (S2)
 *   - an ehmpath box never falls to as-human; its miss names as-ambient as the on-purpose fix
 *   - a miss on every rung names each spot checked, why as-human did not send, and the fix
 *
 * .note = the fault rule, once: a read inside the ehmpath walk (keyrack, the robot gh login) is
 *         that spot's miss (F24); the human's gh login read is the as-human send itself, so a
 *         fault there holds loud
 *
 * .note = a test env with no stub gh declared never reads ambient; it takes the keyrack path, so
 *         no test reaches a real gh login and the extant keyrack-default tests hold (F17)
 *
 * .returns authSource = the spot that paid for the ehmpath robot, or the ambient email for
 *          as-human; null for the test-env keyrack path and for an as-human send with no email
 */
export const getGithubTokenByEhmpathFirst = async (
  input: Record<string, never>,
  context: {
    env: NodeJS.ProcessEnv;
    shx: (command: string) => Promise<{ stdout: string; stderr: string }>;
    keyrackGet?: typeof keyrack.get;
  },
): Promise<
  | { token: string; role: 'as-robot'; authSource: AuthSource | null }
  | { token: null; role: 'as-human'; authSource: AuthSource | null }
> => {
  // a test env with no stub never reads ambient (F17)
  if (!isAmbientReadAllowed({ env: context.env }))
    return getGithubTokenFromKeyrackDefault({}, context);

  // as-ehmpath first, exactly as --auth as-ehmpath reads it: keyrack (org pinned, so a repo with
  // no keyrack.yml still reads the robot slug), then the robot gh login (F38)
  const identity = await getAmbientIdentity({}, context);
  const walk = await getEhmpathTokenByViaOrMisses(
    {
      spots: ['keyrack', 'ambient'],
      keyrackOrg: KEYRACK_EHMPATH_ORG_PINNED,
      identity,
    },
    context,
  );
  if ('token' in walk)
    return {
      token: walk.token,
      role: 'as-robot',
      authSource: { auth: 'as-ehmpath', spot: walk.spot },
    };

  // as-human next: never on an ehmpath box, and only under a stored gh login
  const envTokenName = asGhEnvTokenName({ env: context.env });
  if (identity.kind === 'ehmpath')
    throw asEhmpathFirstMissError({
      founds: walk.founds,
      identity,
      envTokenName,
    });
  const loginHuman = await getAmbientReadOrNone(
    { command: AMBIENT_READ_GH_LOGIN },
    context,
  );
  if (!loginHuman)
    throw asEhmpathFirstMissError({
      founds: walk.founds,
      identity,
      envTokenName,
    });
  return {
    token: null,
    role: 'as-human',
    authSource:
      identity.kind === 'human'
        ? { auth: 'as-human', spot: 'ambient', email: identity.email }
        : null,
  };
};

/**
 * .what = the keyrack robot token at the extant default coordinate
 * .why = every test env with no stub gh keeps the send it always had, byte for byte (its slug
 *        still reads the cwd repo's org)
 */
const getGithubTokenFromKeyrackDefault = async (
  input: Record<string, never>,
  context: {
    shx: (command: string) => Promise<{ stdout: string; stderr: string }>;
    keyrackGet?: typeof keyrack.get;
  },
): Promise<{ token: string; role: 'as-robot'; authSource: null }> => {
  const { token } = await genAuthFromKeyrack(
    { ...KEYRACK_EHMPATH_COORDINATE, org: KEYRACK_ORG_TEST_ENV },
    { shx: context.shx, keyrackGet: context.keyrackGet },
  );
  return { token, role: 'as-robot', authSource: null };
};
