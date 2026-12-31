# define.roles-in-behavior-delivery

> **one behavior, delivered across a fleet: each seat owns one artifact, and hands the rest to the
> seat that owns it.** read this to know what each seat in a delivery owes.

## .the seats

the coordinator is **a seat, not a role**: the director that owns the crews fills it, and there is
no separate seat for it (why the word:
`domain.terms/role=shepherd/term=delivery.coordinator._.choice._.md`).

| seat | role | owns | does |
|---|---|---|---|
| **sponsor** | the human | the approval of the surbehavior's vision and blueprint, the shipgate, quota, credentials, scope | grants the shepherd's charter; approves the surbehavior's blueprint, and its vision unless the director did; answers the taste calls and one-way calls the shepherd flags; reviews and releases each pull at the shipgate |
| **shepherd** | shepherd + decomposer + behaver + dispatcher, by a charter granted | the roadmap, every question the surbehavior's blueprint answers, and every subbehavior gate up to the shipgate; the behavior's authority | hands the roadmap to the coordinator; reviews and approves each subbehavior's vision, blueprint, playtest, and any other gate that coheres with the surbehavior, and the surbehavior's own gates past its vision and blueprint; decides each question of fit; posts each task's status against the roadmap; first-pass reviews each pull; re-cuts the roadmap when delivery breaks it |
| **coordinator** | director | the delivery: which tree builds which task, and its status | may approve the surbehavior's vision; is the first of two reviewers of its blueprint, never the only one; delivers against the shepherd's roadmap and builds none of its own: sprouts one tree per task in dependency order; seats and supervises each crew; carries each verdict to its crew, and gets each gate the shepherd authorized typed as approved; reports every status and drift to the shepherd; sends each subbehavior gate and question of fit to the shepherd, never past it; surfaces each shipgate to the sponsor; fells each tree once its task is released. it never re-cuts the roadmap, widens a task, sprouts a tree for work the roadmap does not name, decides a subbehavior's fit, or sends a fit question to the sponsor: a drift it finds is reported first, then cured on the shepherd's verdict |
| **foreman** | foreman | one crew's surgoal | guides its driver from the charter it was granted; escalates to the coordinator |
| **driver** | mechanic | one task's code, in one tree | builds, tests, opens the pull |

## .the flows

```
shepherd ──roadmap, dispatches, verdicts──▶ coordinator ──sprout, seat, steer──▶ crews (foreman + driver)
    ▲                                           │                                     │
    └──status, drift, questions of fit──────────┘◀──────────── status, blocks ────────┘
                                                │
                                                └──shipgates, with the exact command──▶ sponsor
```

- the **roadmap** flows down once, and again on each re-cut
- **status** flows up: crew → coordinator → shepherd, who posts it against the roadmap
- a **question of fit** flows up to the shepherd and stops there. a taste call or a one-way call goes on
  to the sponsor as a flag with a pick, and the crew drives on
- a **subbehavior gate** (its vision, its blueprint, any other) flows to the shepherd and stops there. the
  shepherd authorizes it, tells the coordinator, and the coordinator gets the approval typed
- a **shipgate** flows to the sponsor, after the shepherd's first pass (`define.shippable-and-shipgate`)
- who approves what, gate by gate: `rule.require.shepherd-approves-each-subbehavior-up-to-the-shipgate`

## .the test, for any act

> **"which seat owns what this act changes?"**

the roadmap, a question the surbehavior's blueprint answers, or a subbehavior gate → the shepherd · a crew or a tree → the
coordinator · the shipgate, a grant, or the wish → the sponsor · the code of one task → its driver.

## .the rules of each seat

- shepherd: `define.shepherd-behavior`, its rule pairs, and `roadmap.progress.get`
- coordinator: its seat entry above
