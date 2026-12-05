import { AMBIENT_READ_GH_LOGIN } from './AMBIENT_READ_GH_LOGIN';
import { AMBIENT_READ_GH_VIEWER_LOGIN } from './AMBIENT_READ_GH_VIEWER_LOGIN';
import type { AmbientIdentity } from './AmbientIdentity';
import { AmbientReadFaultError } from './AmbientReadFaultError';
import { getAmbientIdentity } from './getAmbientIdentity';
import { getAmbientReadOrNone } from './getAmbientReadOrNone';
import { isEhmpathRobotLogin } from './isEhmpathRobotLogin';

/**
 * .what = the ehmpath token from the box's own gh login, or what the box held and its fix
 * .why = as-ehmpath falls back to the ambient login, but only for an ehmpath token: the box's
 *        git config user.email must be an ehmpath one, and the gh login itself a robot's (a
 *        seaturtle bot, or a listed robot user).
 *        a human's box, or a human's gh login behind an ehmpath email, must never pay as the robot
 *
 * .note = "ambient" is the effective git config of the repo the skill runs in (repo-local over
 *         global), plus the host's gh login (AMBIENT_READ_GH_LOGIN: the stored login, never an
 *         env token). the email bar reads first, so a human's box never reaches the gh read
 *
 * .note = identity null means this spot reads it; the default passes the identity it already
 *         read, so the email is read once per send
 *
 * .note = a read that faults is this spot's miss, named with its exit and fix, so a walk goes
 *         on to its next spot; the test guard's refusal is no fault, and it rethrows
 */
export const getEhmpathTokenFromAmbient = async (
  input: { identity: AmbientIdentity | null },
  context: {
    env: NodeJS.ProcessEnv;
    shx: (command: string) => Promise<{ stdout: string; stderr: string }>;
  },
): Promise<
  { token: string } | { miss: { row: string; fix: string | null; cause: null } }
> => {
  try {
    return await getEhmpathTokenFromAmbientReads(input, context);
  } catch (error) {
    if (!(error instanceof AmbientReadFaultError)) throw error;
    return {
      miss: {
        row: `ambient: the ambient read \`${error.command}\` failed (exit ${error.exitCode ?? 'none, cut off'}) — ${error.execError}`,
        fix: `check that \`${error.command}\` runs on this box, or skip the ambient spot: --auth as-ehmpath-via-keyrack`,
        cause: null,
      },
    };
  }
};

/**
 * .what = the three ambient reads, in order: the identity, the gh login's token, then the name of
 *         that login
 * .note = the token reads before the login name: with no stored login, `gh auth token` exits 1
 *         (a clean "none"), where the graphql read would exit on an auth fault
 */
const getEhmpathTokenFromAmbientReads = async (
  input: { identity: AmbientIdentity | null },
  context: {
    env: NodeJS.ProcessEnv;
    shx: (command: string) => Promise<{ stdout: string; stderr: string }>;
  },
): Promise<
  { token: string } | { miss: { row: string; fix: string | null; cause: null } }
> => {
  // read the identity the box declares, unless the caller already did
  const identity = input.identity ?? (await getAmbientIdentity({}, context));
  if (identity.kind === 'none')
    return {
      miss: {
        row: 'ambient: git config user.email unset',
        fix: null,
        cause: null,
      },
    };
  if (identity.kind === 'human')
    return {
      miss: {
        row: `ambient: git config user.email = ${identity.email}, not an ehmpath email`,
        fix: null,
        cause: null,
      },
    };

  // read the token of the box's stored gh login
  const token = await getAmbientReadOrNone(
    { command: AMBIENT_READ_GH_LOGIN },
    context,
  );
  if (!token)
    return {
      miss: {
        row: 'ambient: ehmpath email, but gh holds no login',
        fix: 'log gh in as the ehmpath account: gh auth login',
        cause: null,
      },
    };

  // name the login that owns that token; only a robot's login (a seaturtle bot, or a listed
  // robot user) holds an ehmpath token
  const login = await getAmbientReadOrNone(
    { command: AMBIENT_READ_GH_VIEWER_LOGIN },
    context,
  );
  if (!login)
    return {
      miss: {
        row: 'ambient: ehmpath email, but gh could not name its login',
        fix: 'check that `gh api graphql` reaches github, or skip the ambient spot: --auth as-ehmpath-via-keyrack',
        cause: null,
      },
    };
  if (!isEhmpathRobotLogin({ login }))
    return {
      miss: {
        row: `ambient: ehmpath email, but gh login = ${login}, neither a seaturtle bot nor a listed robot user`,
        fix: 'log gh in as the ehmpath account: gh auth login',
        cause: null,
      },
    };
  return { token };
};
