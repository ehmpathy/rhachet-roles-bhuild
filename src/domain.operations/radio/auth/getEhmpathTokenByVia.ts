import { ConstraintError } from 'helpful-errors';
import type { keyrack } from 'rhachet/keyrack';

import type { AmbientIdentity } from './AmbientIdentity';
import { asEhmpathAuthMisses } from './asEhmpathAuthMisses';
import { asEhmpathAuthMissMetadata } from './asEhmpathAuthMissMetadata';
import type { EhmpathSpot } from './EhmpathSpot';
import {
  FIX_FINAL_AS_HUMAN,
  getEhmpathAuthMissMessage,
} from './getEhmpathAuthMissMessage';
import { getEhmpathTokenByViaOrMisses } from './getEhmpathTokenByViaOrMisses';

/**
 * .what = the ehmpath robot token from the first of its spots that holds one, in the order given
 * .why = every value that sends only as the ehmpath robot reads its spots through this one walk,
 *        so the order alone differs and a miss reads the same on each path:
 *          - as-ehmpath              keyrack, then ambient
 *          - as-ehmpath-via-keyrack  keyrack only, so a keyrack fault is never masked
 *          - as-ehmpath-via-ambient  ambient only
 *
 * .note = each call names its keyrack org (pinned, or null for the cwd repo's), so one call
 *         reads one slug; and the identity it already read, if any, so the email is read once
 *
 * .name = `get<Noun>`, not `getOne<Noun>`, to match its caller `getGithubTokenByAuthArg` and
 *         its two leaves `getEhmpathTokenFrom{Keyrack,Ambient}`: a token is singular by nature,
 *         and the auth folder names every token read this one way
 *
 * .throws ConstraintError that names each spot checked, what each held, and the fix
 */
export const getEhmpathTokenByVia = async (
  input: {
    auth: string | null;
    spots: EhmpathSpot[];
    keyrackOrg: string | null;
    identity: AmbientIdentity | null;
  },
  context: {
    env: NodeJS.ProcessEnv;
    shx: (command: string) => Promise<{ stdout: string; stderr: string }>;
    keyrackGet?: typeof keyrack.get;
  },
): Promise<{ token: string; spot: EhmpathSpot }> => {
  // walk the spots; the first that holds a token pays
  const walk = await getEhmpathTokenByViaOrMisses(input, context);
  if ('token' in walk) return walk;

  // no spot paid; name each one checked
  const keyrackFound =
    walk.founds.find((entry) => entry.spot === 'keyrack')?.found ?? null;
  throw new ConstraintError(
    getEhmpathAuthMissMessage({
      auth: input.auth,
      misses: asEhmpathAuthMisses({
        founds: walk.founds.map((entry) => entry.found),
      }),
      fixFinal: FIX_FINAL_AS_HUMAN,
    }),
    asEhmpathAuthMissMetadata({ auth: input.auth, keyrackFound }),
  );
};
