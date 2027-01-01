---
from: enroll-impl-arch-defects/r011/blocker.6
repo: ehmpathy/rhachet-roles-bhuild
task: dropped. the draft sits in the route's own .route/, which the fellable judge passes over, so it is fine
hazardous: no. the file is a draft under the own `.route/` of the route; no run reads it back
pointless: no. a move of the write into the contract changes the sample the vision shows and its test
bothersome: no. the approved vision names the write
---
# the `flagged?` judge writes the description draft, where the contract could

from the route `feat-shipgate-refuses-unsent`, of `ehmpathy/rhachet-roles-bhuild`.

- **where**: `getShipVerdict.ts`, `judgeFlagged`: it calls `mkdirSync` and `writeFileSync` on each refused run
- **the cause**: the approved vision says the judge writes the description file and prints the command that sets it, so the judge owns the write
- **the shape of the repair**: the verdict carries the draft text, and `routeShipJudge` writes it; the judge then reads and answers only. the vision sample and its tests follow
- **why it is not done here**: the vision approved the write in the judge, so a move is a change of the approved design, for the sponsor to rule
