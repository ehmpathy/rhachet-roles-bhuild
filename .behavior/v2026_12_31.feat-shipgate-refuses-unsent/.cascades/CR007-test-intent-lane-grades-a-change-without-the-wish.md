---
from: self
repo: ehmpathy/rhachet-roles-bhuild
task: null
---
# the test-intent lane grades a changed test without the wish that asked for it

from the route `feat-shipgate-refuses-unsent`, of `ehmpathy/rhachet-roles-bhuild`.

- **what happened**: the wish asked for three changes to what the tail stones require: their judges, the order of the release steps, and the send of a cascade from its file. each changed an assertion of a test of the templates. the lane `enroll-verif-test-intent` raised all three as blockers, since a changed criterion is a blocker by its prompt. the driver disputed each, the lane spent its whole budget of three rounds, and a director's word closed it: the wish itself asks for the three
- **the layer that should have caught it**: the lane's prompt, in `src/domain.operations/behavior/init/templates/5.3.verification.guard`. it tells the reviewer that a loosened or changed criterion is a blocker, and gives it no wish, vision, or criteria to test the change against. so a change the wish asks for and a change that slips past it read the same
- **the three whys**: the lane raised a blocker because an assertion changed · it could not tell an asked-for change from a slip, because it never read what was asked · it never read it, because its prompt names only the prior conversation
- **a small idea, to be skepticized**: the lane reads `$route/0.wish.md` and `$route/1.vision.yield.md`, and asks of each changed assertion: does the wish or the vision ask for this? yes → name the line that asks, and grade it met. no → the blocker stands as it does now
