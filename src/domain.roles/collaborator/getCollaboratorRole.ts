import { Role } from 'rhachet';

import { asPeerCheckHook } from '../.shared/asPeerCheckHook';
import { asRoleSkillHook } from '../.shared/asRoleSkillHook';

/**
 * .what = the roles the collaborator composes with, as `<repo>/<role>`
 * .why  = the one place they are declared: the boot check, the identity clamp,
 *         and the cite clamp all read this list. achiever is the goal store the
 *         track-every-ask cues name; every other neighbour is cited generically
 */
export const PEERS_OF_COLLABORATOR = ['bhrain/achiever'] as const;

export const ROLE_COLLABORATOR: Role = Role.build({
  slug: 'collaborator',
  name: 'Collaborator',
  purpose:
    'help each peer seat grow stronger at its own job, never take it; hold delegated authority from order to outcome, and report before asked',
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
        // the peer check, built from PEERS_OF_COLLABORATOR
        asPeerCheckHook({ role: 'collaborator', peers: PEERS_OF_COLLABORATOR }),
      ],
      onTool: [],
      onStop: [
        // refuse a reply that holds work for a pick from above with no charter limit or human-only gate named
        asRoleSkillHook({
          role: 'collaborator',
          skill: 'collaborator.decision.hold.check',
          args: [],
        }),
      ],
    },
  },
});
