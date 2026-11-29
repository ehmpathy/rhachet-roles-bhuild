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
    dirs: [],
  },
  inits: {
    dirs: { uri: __dirname + '/inits' },
    exec: [],
  },
  keyrack: { uri: __dirname + '/keyrack.yml' },
  hooks: {
    onBrain: {
      onBoot: [],
      onTool: [],
      onStop: [
        // remind the human of queued radio tasks in one line, the stock line byte for byte, never a block;
        // a bash front that starts no node when no record is queued, and keeps its verdict between stops
        {
          command:
            'bash .agent/repo=bhuild/role=dispatcher/inits/claude.hooks/stop.radio-held-reminder.sh',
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
