---
from: enroll-impl-arch-defects/r011/blocker.2
repo: ehmpathy/rhachet-roles-bhuild
task: null
hazardous: no. the queue read already fails closed on a fault; a task that has the word of an empty queue in its title reads as empty only by a rare title
pointless: no. a read in-process needs the queue reader exported by the dispatcher, a change outside this route
bothersome: no. no part of this change is built on the prose of the queue verb
---
# the queue is read by prose, and a cascade is matched to its task by a bare number

from the route `feat-shipgate-refuses-unsent`, of `ehmpathy/rhachet-roles-bhuild`.

- **where**: `getShipVerdict.ts`, `isRadioQueueNotEmpty` (matches the word of an empty queue in the output of `rhx radio.task.queue get`); `judgeDispatched` (a cascade whose `task:` names any real issue of its repo passes)
- **the cause**: the dispatcher exposes a verb for a human, and no reader for code
- **the shape of the repair**: the dispatcher exports a queue reader that returns a count, and `fellable?` and `dispatched?` read it in-process, so one judge owns it. `radio.task.push --from` stamps the cascade key (`cascade: CL004`) into the task body, and `dispatched?` checks the body of the task for the key of the file
- **the stale pass**: a passed judge is served again while the pull, the tree, or the queue changed (`CR004-bhrain-judge-pass-cache-reads-no-external-data.md` asks bhrain for an opt-out). until it lands, a ship reruns the judges by an edit of the guard
- **why it is not done here**: the reader is a change of the dispatcher role; the stamp is a change of the contract of `--from`, which the approved vision fixes
