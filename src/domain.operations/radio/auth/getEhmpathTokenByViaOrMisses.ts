import type { keyrack } from 'rhachet/keyrack';

import type { AmbientIdentity } from './AmbientIdentity';
import type { EhmpathSpot } from './EhmpathSpot';
import type { EhmpathSpotFound } from './EhmpathSpotFound';
import { getEhmpathTokenFromAmbient } from './getEhmpathTokenFromAmbient';
import { getEhmpathTokenFromKeyrack } from './getEhmpathTokenFromKeyrack';

/**
 * .what = the ehmpath robot token from the first of its spots that holds one, or what each held
 * .why = the as-ehmpath values throw on a miss; the default goes on to as-human. both walk the
 *        spots here, so the read order and the miss rows are the same on every path
 *
 * .note = a spot that faults (an ambient read that exits with a fault) is that spot's miss, so
 *         the walk goes on to the next spot
 */
export const getEhmpathTokenByViaOrMisses = async (
  input: {
    spots: EhmpathSpot[];
    keyrackOrg: string | null;
    identity: AmbientIdentity | null;
  },
  context: {
    env: NodeJS.ProcessEnv;
    shx: (command: string) => Promise<{ stdout: string; stderr: string }>;
    keyrackGet?: typeof keyrack.get;
  },
): Promise<
  | { token: string; spot: EhmpathSpot }
  | { founds: { spot: EhmpathSpot; found: EhmpathSpotFound }[] }
> => {
  // read each spot in order; the first that holds a token pays
  const founds: { spot: EhmpathSpot; found: EhmpathSpotFound }[] = [];
  for (const spot of input.spots) {
    const found =
      spot === 'keyrack'
        ? await getEhmpathTokenFromKeyrack({ org: input.keyrackOrg }, context)
        : await getEhmpathTokenFromAmbient(
            { identity: input.identity },
            context,
          );
    if ('token' in found) return { token: found.token, spot };
    founds.push({ spot, found });
  }
  return { founds };
};
