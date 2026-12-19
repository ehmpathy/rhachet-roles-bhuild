import { Role } from 'rhachet';

export const ROLE_DISPATCHER: Role = Role.build({
  slug: 'dispatcher',
  name: 'Dispatcher',
  purpose:
    'broadcast and receive tasks via radio channels; text peer clones via the phone',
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
  keyrack: { uri: __dirname + '/keyrack.yml' },
  hooks: {
    onBrain: {
      // the whole active board at each session start (startup, resume, clear, compact): a fresh or
      // compacted session has no context, while the seen mark survives it. the skill runs direct, so
      // a board with naught to show prints naught. a role that wants its own tag wires its own hook
      onBoot: [
        {
          command: `bash ./node_modules/rhachet-roles-bhuild/dist/domain.roles/dispatcher/skills/bulletin.sh get --for @all --when hook.onBoot`,
          timeout: 'PT180S',
        },
      ],
      // each post this clone has not yet been shown, once, at its next prompt. a Stop hook's stdout at
      // exit 0 never reaches the brain, so the board rides the prompt
      onTalk: [
        {
          command: `bash ./node_modules/rhachet-roles-bhuild/dist/domain.roles/dispatcher/skills/bulletin.sh get --for @all --when hook.onTalk`,
          timeout: 'PT180S',
        },
      ],
      onTool: [],
      onStop: [
        // remind the human of held radio tasks in one line; direct cli call, no rhachet header in the hook json
        {
          command: `node -e "import('rhachet-roles-bhuild/cli').then(m => m.cli.radioTaskQueue())" -- get --when hook.onStop`,
          timeout: 'PT10S',
        },
        // tell the clone of each text held for it, in case its tree's phone daemon has failed;
        // exits 2 only when it told a text, so the clone reads it before it stops
        {
          command: `node -e "import('rhachet-roles-bhuild/cli').then(m => m.cli.phoneNotifications())" -- get --when hook.onStop`,
          timeout: 'PT30S',
        },
      ],
    },
  },
});
