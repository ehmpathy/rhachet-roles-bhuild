import { Role } from 'rhachet';

export const ROLE_DECOMPOSER: Role = Role.build({
  slug: 'decomposer',
  name: 'Decomposer',
  purpose:
    'decompose the large into parts, and entask the parts into tasks, each one release',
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
    dirs: { uri: __dirname + '/inits' },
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
