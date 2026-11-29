# dispatcher

the dispatcher role dispatches work three ways: tasks via radio channels, plain directed text
between clones via the phone, and temporary notices to every clone via the bulletin board.

## skills

### radio — broadcast tasks

- `radio.task.push` - broadcast tasks to a channel (gh.issues, os.fileops)
- `radio.task.pull` - receive tasks from a channel
- `radio.task.queue` - read, amend, drop, and drain the tasks held for the radio: `get | set | del | drain` (a blocked push is held, then delivered by the next push or drain that gets through; a record that upstream refuses or faults on is set aside and the rest still deliver; a record file that cannot be read fails loud, named, with its fix, and is never skipped)

### phone — text peer clones

- `phone.text` - send a text to a peer clone or a group (`--into group:<id>`), read this clone's thread, or withdraw a QUEUED text; the text is written into the receiver's inbox, on this grove or across one
- `phone.contacts` - read, grant, or revoke the peers this clone may text beyond its own tree
- `phone.contacts.uses` - the meter on whether this tree's clones may manage their own contacts (a human sets it)
- `phone.daemon` - check, start, or stop the tree's daemon, which says each text held for its clones over `rhx clone say`
- the onStop hook tells a clone of each text held for it, so a text reaches its clone even when the daemon has failed

### bulletin — post a temporary notice to every clone

- `bulletin` - `set | get | del | check` one notice board per repo, read by every worktree of it; each post names its author, a tag (`@all` or `role=<slug>`), and an expiry (`--ttl`, `--expires-at`, `--expires-if`)
- the onTalk hook shows each clone every post it has not yet seen, once; the onBoot hook shows the whole active board at each session start
- `set` wakes each idle clone the tag reaches through the phone daemon, so a clone parked at its prompt reads the post at once
- `set` refuses a law: a post that declares never / always / a director must, or an expiry that waits on a rule change. a law goes in a role brief (`rule.forbid.a-law-in-a-bulletin`, `rule.forbid.broadcast-what-a-brief-owns`)
- the dispatcher's hooks read `@all`. a role that wants its own tag wires its own onTalk + onBoot hooks: `bash ./node_modules/rhachet-roles-bhuild/dist/domain.roles/dispatcher/skills/bulletin.sh get --for role=<slug> --when hook.onTalk`
- cutover from a repo-local copy of the board, inside the main checkout, before the first new post: `rhx cpsafe --from '.agent/bulletins/*.md' --into .agent/.bulletins/`, unwire the local hooks, then post one `@all` notice that names the move. remove the prior dir once each seat has read the new board

## purpose

enables distributed coordination between humans and clones: tasks via broadcast channels, and
direct text between a director and its crews, both ways, with no pane keystroke.
