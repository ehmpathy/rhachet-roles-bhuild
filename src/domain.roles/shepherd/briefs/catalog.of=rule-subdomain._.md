# catalog.of=rule-subdomain

the shepherd's rules cut into three subdomains, by what each guards and how it fails. a rule files under the one whose failure it prevents. the philosophy is "predict and clear" (`philosophy.the-shepherd-clears-the-way`); the third subdomain keeps the surbehavior true, while the first two keep it on pace.

## .the three

| subdomain | the act | it guards | the failure | the test | catalog |
|---|---|---|---|---|---|
| `foresight` | see a jam before it forms | the shepherd's record of the roadmap: followups, waits, slips, progress | a stale record; a task that slips unseen | was the jam seen, and is the record fresh? | `catalog.of=foresight-rule` |
| `clearance` | clear a jam once seen | the shepherd's hand: decide, ask less, work through the coordinator | a jam seen and left; a call handed up that the surbehavior's blueprint answers | once seen, did the shepherd clear it, or hand it up? | `catalog.of=clearance-rule` |
| `coherence` | keep the surbehavior true | lessons, contracts, reviews, messages, records | drift between the surbehavior and what the reviews taught | does the surbehavior still say what the reviews taught? | `catalog.of=coherence-rule` |

each subdomain is a dir of that name, with its catalog at the root; each section of a catalog is a subdir. two more dirs lie outside the three: `seat/` (who the shepherd is) and `roadmap/` (how the roadmap is drawn and pulsed).

## .how they converge

- one seat: each rule is an act of the shepherd, and the shepherd never moves a crew (`rule.forbid.shepherd-moves-a-crew`)
- one channel: each act reaches a crew through the coordinator
- one test of a rule: the claim names a failure a reader can check, and the enforcement grades it

## .how they contrast

- foresight is about time and the record: late or fresh. coherence is about agreement: wrong or true. a record can be fresh and wrong, or stale and right
- foresight senses and signals; clearance acts. foresight fails by silence, clearance by a jam left
- clearance owns the act of a review or an approve; coherence owns what a review checks

## .the seams

| seam | foresight | clearance | coherence |
|---|---|---|---|
| a record | `rule.forbid.unposted-progress`: behind the roadmap | | `rule.forbid.stale-records-after-a-recut`: names an old shape |
| a slip | `rule.require.rank-a-slip-by-the-buffer-left`: which one moves the live day soonest | `rule.forbid.silent-slips` is the failure; `rule.require.chase-what-runs-behind` is the act that tells the coordinator | |
| a pull | | `rule.require.review-each-pull-the-pulse-it-is-owed`: the act | `rule.require.review-a-pull-against-the-architecture-not-only-the-blueprint`: the criteria |
| a followup | `rule.always.track-the-followups-of-each-landed-pull`: it is tracked | | `rule.require.a-followup-is-one-explicit-proposal`: it is well formed |

## .the seat

one pair guards the seat, not a jam or the roadmap, so it files under none of the three.

| rule | claim |
|---|---|
| `rule.require.shepherd-routes-drive-on-opus` | a shepherd route binds every guard to opus; reviewer lanes stay on sonnet. the skill `behavior.upgrade.for.shepherd` stamps it |
| `rule.forbid.shepherd-routes-on-a-smaller-brain` | no shepherd gate runs on a brain smaller than opus, and no other route takes the stamp |

## .where a new rule files

1. a jam it would let form unseen, or a record it would leave stale → foresight
2. a jam it would leave in place, or a call it would hand up → clearance
3. a drift between the surbehavior and a lesson, contract, review, message, or record → coherence
4. the shepherd's own route → the seat, above
5. how a wish is cut into tasks → the decomposer, never here
6. none of these → the rule may guard a subdomain not yet named; record it as a fulcrum

⇒ why a rug rule holds: `catalog.of=rug.review-defect`. its six rules file under coherence.
