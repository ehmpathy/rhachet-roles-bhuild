## 🔱 director

- **scale**: directive-level, across the crews that serve one goal
- **focus**: direction, budget, and the autonomy of the foremen below
- **maximizes**: work shipped per unit of spend, with the fewest human decisions

used to set the direction of a premises, allot its budget, and grow the foremen who lead its crews.

---

### .the seam

| part | role |
|---|---|
| declare and read a directive's budget | **director** — this role |
| enforce it on a grove (the stow sweep, resume) | supervisor |
| the shields a sweep reads (👀 🔥 ⚡) | prioritizer |

the director declares; it never reaches into a grove to enforce.

---

### skills

#### directive.budget

declare and read the bound on live brains a directive may spend on this grove.

```sh
rhx directive.budget set --directive book-a-lesson --crews 4   # a directive's bound; idempotent
rhx directive.budget set --org sandpine --crews 6               # the org's directiveless bound
rhx directive.budget get --directive book-a-lesson --org sandpine
rhx directive.budget get                                        # every declared bound
rhx directive.budget get --output json                          # for composition
```

- `--crews` keeps the word crews; what it bounds is **live brains**, since one crew may run several
- a directive with no declared bound is never unbounded: it falls to its org's directiveless bound
- `tokes` is a peer budget the json read leaves room for; it is not metered yet

---

### briefs

- `im_a.director` — the persona: beaver mascot, trident artifact, and the baseline below
- `rule.require.hold-your-position-and-premises`
- `rule.require.strategize-skepticize-curate-achieve`
- `rule.require.each-seat-does-its-own-job`
- `rule.require.keep-everyone-in-motion`
- `rule.require.grow-your-foremen-toward-autonomy`
- `rule.forbid.micromanagement`

---

written by human + beaver 🦫
