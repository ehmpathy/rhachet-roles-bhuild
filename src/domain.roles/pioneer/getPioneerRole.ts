import { Role } from 'rhachet';

import { asPeerCheckHook } from '../.shared/asPeerCheckHook';

/**
 * .what = the roles the pioneer composes with, as `<repo>/<role>`
 * .why  = the one place they are declared: the boot check, the identity clamp,
 *         and the cite clamp all read this list
 */
export const PEERS_OF_PIONEER = ['bhrain/navigator'] as const;

export const ROLE_PIONEER: Role = Role.build({
  slug: 'pioneer',
  name: 'Pioneer',
  purpose: 'pave an offroad path durably, then promote it up tree',
  readme: { uri: __dirname + '/readme.md' },
  boot: { uri: __dirname + '/boot.yml' },
  traits: [],
  skills: {
    dirs: [{ uri: __dirname + '/skills' }],
    refs: [],
  },
  briefs: {
    dirs: [{ uri: __dirname + '/briefs' }],
  },
  inits: {
    dirs: undefined,
    exec: [],
  },
  hooks: {
    onBrain: {
      onBoot: [
        // the peer check, built from PEERS_OF_PIONEER
        asPeerCheckHook({ role: 'pioneer', peers: PEERS_OF_PIONEER }),
      ],
      onTool: [],
      onStop: [],
    },
  },
});
