---
from: self
repo: ehmpathy/rhachet-roles-ehmpathy
task: null
---
# what is owed

`rhx teesafe` has two defects, met while this route wrote files.

- it trims the final newline of the text piped into it, so a file written through it ends with no newline, and the repo's format and review tools flag that. the caller has to restore the newline by a second edit
- `rhx teesafe --help` does not print its usage, so the caller cannot learn an `--append` or a newline flag from the tool

- owner: the teesafe skill in ehmpathy/rhachet-roles-ehmpathy (mechanic role)
- why not here: the skill ships from that repo, and this pull is for the promise rules alone
- the shape of the repair: write the piped text byte for byte (keep a final newline if the input has one), print usage on `--help` and `-h`, and add a clamp that pipes `a\n` and reads back `a\n`

🟡 this text will be public. it names no private fact.
