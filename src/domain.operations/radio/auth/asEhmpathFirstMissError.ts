import { ConstraintError } from 'helpful-errors';

import type { AmbientIdentity } from './AmbientIdentity';
import { asEhmpathAuthMisses } from './asEhmpathAuthMisses';
import { asEhmpathAuthMissMetadata } from './asEhmpathAuthMissMetadata';
import type { EhmpathSpot } from './EhmpathSpot';
import type { EhmpathSpotFound } from './EhmpathSpotFound';
import {
  FIX_FINAL_AS_AMBIENT,
  getEhmpathAuthMissMessage,
} from './getEhmpathAuthMissMessage';

/**
 * .what = the miss of the default (no --auth): as-ehmpath found no token, and as-human could not send
 * .why = the default is coalesce(as-ehmpath, as-human), so its miss names each ehmpath spot it
 *        checked, then why as-human did not send, then the fix
 *
 * .note = why as-human did not send, by the box:
 *   - an ehmpath email → as-human refuses there (S2); the last fix is as-ambient, on purpose
 *   - any other email, or none → gh holds no stored login; an env token (GH_TOKEN or GITHUB_TOKEN)
 *     never answers for an as-human send, so the miss names it, and the value that sends with it
 */
export const asEhmpathFirstMissError = (input: {
  founds: { spot: EhmpathSpot; found: EhmpathSpotFound }[];
  identity: AmbientIdentity;
  envTokenName: string | null;
}) => {
  // the ehmpath spots, in read order
  const missesEhmpath = asEhmpathAuthMisses({
    founds: input.founds.map((entry) => entry.found),
  });
  const keyrackFound =
    input.founds.find((entry) => entry.spot === 'keyrack')?.found ?? null;
  const metadata = asEhmpathAuthMissMetadata({ auth: null, keyrackFound });

  // an ehmpath box: as-human refuses, so the last fix is as-ambient
  if (input.identity.kind === 'ehmpath')
    return new ConstraintError(
      getEhmpathAuthMissMessage({
        auth: null,
        misses: [
          ...missesEhmpath,
          {
            row: `as-human: refused, git config user.email = ${input.identity.email} is an ehmpath email`,
            fix: null,
          },
        ],
        fixFinal: FIX_FINAL_AS_AMBIENT,
      }),
      metadata,
    );

  // a human box, or one with no email: as-human needs a stored gh login
  const rowHuman = input.envTokenName
    ? `as-human: gh holds no stored login, and an as-human send never uses the env ${input.envTokenName}`
    : 'as-human: gh holds no login';
  return new ConstraintError(
    getEhmpathAuthMissMessage({
      auth: null,
      misses: [
        ...missesEhmpath,
        { row: rowHuman, fix: 'log gh in as yourself: gh auth login' },
      ],
      fixFinal: input.envTokenName
        ? `send with the env token, on purpose: --auth 'as-robot:env(${input.envTokenName})'`
        : null,
    }),
    {
      ...metadata,
      email: input.identity.kind === 'human' ? input.identity.email : null,
      envTokenName: input.envTokenName,
    },
  );
};
