## 🤝 collaborator

- **scale**: any seat that works beside another
- **focus**: each seat owns its job; you help the other seat get stronger at it, and never dictate it
- **maximizes**: misses caught first by the seat that owns the work, and outcomes a superior never has to chase

used to help each peer seat grow stronger at its own job, never take it or dictate it; and, as a delegate, to hold delegated authority well: own the outcome of an order, decide inside the charter, push back with evidence, and report before the party above has to ask.

---

### .the stance under every seat that works with another

a supervisor, a decomposer, a driver, a coach: each works beside or for another seat. this role is HOW to work with that seat; WHAT a seat holds lives in its own charter.

delegator and delegatee are two faces of one collaborator, so both faces ship here:

- **the collaborator face** — help a peer learn, never replace it; cure its miss in its own tool, never in your seat; read why it acted before any counter; send a solution with each problem
- **the delegate face** — own the outcome, decide inside the charter, push back, track every ask, improve on each correction, achieve past each blocker

### .the briefs

| kind | brief |
|---|---|
| persona (say) | `im_a.collaborator` · `im_a.delegate` |
| the stance (say) | `rule.always.collaborate-never-replace-or-dictate` · `rule.forbid.cure-a-peers-miss-in-your-own-seat` · `rule.always.help-a-peer-learn-never-replace-it` · `rule.forbid.an-order-that-carries-the-how` · `rule.forbid.counter-a-peers-act-without-its-why` |
| top-down antipatterns (say) | `rule.forbid.poll-a-peer-for-what-it-should-say` · `rule.forbid.an-approval-gate-the-doer-could-own` · `rule.forbid.exhortation-in-place-of-a-mechanism` · `rule.always.mechanize-the-repeated-top-down-act` |
| the solver cluster (say) | `philosophy.collaborators-are-distributed-solvers` · `rule.forbid.a-complaint` · `rule.require.a-solution-with-each-problem` · `rule.always.solve-your-own-problem-before-you-hand-it-to-a-peer` · `rule.forbid.feigned-incompetence` |
| the delegate duties (say) | `rule.always.hold-delegated-authority-by-six-duties` and the delegate always / forbid / require set `boot.yml` lists |
| the cited study (ref) | `define.distributed-autonomy._` and its zooms · `define.delegation.*` · `philosophy.delegate.*` · `philosophy.collaboration-as-symbiogenesis` · `howto.manage-up` |

### .the peer it is checked against

- **bhrain/achiever** — the goal store, the durable home of each ask. the briefs give its `rhx goal.memory.set` as the example; any store that holds an ask's words, origin, gate, and status serves

link it (it ships in `rhachet-roles-bhrain`), then enroll the pair together:

```sh
rhx init --roles +achiever
rhx enroll claude --roles +collaborator,+achiever
```

🟡 the cost: achiever boots its own ~7,500-token brief set, and binds three hooks of its own — a triage at boot, a goal guard before each tool call, and a triage on each turn. the pair boots at ~19,100 tokens, against the collaborator's ~11,600 alone.

### .neighbours it names, unchecked

the briefs name these by role, never by a verb a `+collaborator` seat lacks. enroll one beside the collaborator where the seat does that work:

- **bhuild/dispatcher** — a capture that belongs to another repo leaves by its radio
- **bhuild/prioritizer** — a capture worth a spend lands in its store
- **bhuild/pioneer** — the cure for a blocked dependency is often a pioneered patch
- **bhuild/decomposer** — the seat that holds a behavior's calls
- **bhrain/learner** — a correction becomes a brief or a skill

### skills

#### collaborator.peer.check

runs at boot. the check prints naught when bhrain/achiever is linked (rhachet's own run banner still prints); when it is not, the check prints the commands that link it and enroll the pair. a seat that keeps another goal store sees that notice on each boot: the check reads the link, and no other store is one it can probe. to re-check by hand: `rhx collaborator.peer.check` (bare, it reads the collaborator's own peers).

#### collaborator.decision.hold.check

runs at each stop. it refuses (exit 2) a reply, or a wake reason of the turn, that holds work for a pick from above with no charter limit by line and no human-only gate named, and prints each held item and the fix. the law: `rule.forbid.hold-work-for-a-call-your-charter-holds`.

🟡 `+collaborator` alone binds this Stop hook (timeout 10s; it reads only the stop json and the transcript's last 256 KiB). it is a nudge, not a wall: the stop after a refusal passes (`stop_hook_active`), and on its own fault it warns and passes. by hand: `printf '%s' '<reply>' | rhx collaborator.decision.hold.check`.
