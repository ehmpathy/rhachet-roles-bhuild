import { Role } from 'rhachet';

export const ROLE_BEHAVER: Role = Role.build({
  slug: 'behaver',
  name: 'Behaver',
  purpose: 'declare clear, buildable, and testable behaviors',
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
      onBoot: [
        {
          // .note = called by path, not via `rhachet run --init`: an unbound boot then
          //         skips the rhachet wrapper's shims and bun start, and pays one bash
          command:
            'bash .agent/repo=bhuild/role=behaver/inits/claude.hooks/sessionstart.boot-behavior.sh',
          timeout: 'PT10S',
        },
      ],
      onTool: [],
      onStop: [],
    },
  },
});
