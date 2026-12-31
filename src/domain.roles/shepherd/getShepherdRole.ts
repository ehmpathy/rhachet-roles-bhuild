import { Role } from 'rhachet';

export const ROLE_SHEPHERD: Role = Role.build({
  slug: 'shepherd',
  name: 'Shepherd',
  purpose:
    "own a behavior's roadmap: watch over, guide, and protect its crews, never herd them",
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
