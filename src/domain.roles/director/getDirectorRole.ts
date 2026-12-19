import { Role } from 'rhachet';

export const ROLE_DIRECTOR: Role = Role.build({
  slug: 'director',
  name: 'Director',
  purpose:
    'set the direction of a premises, allot its budget, and grow the foremen who lead its crews',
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
      onBoot: [],
      onTool: [],
      onStop: [],
    },
  },
});
