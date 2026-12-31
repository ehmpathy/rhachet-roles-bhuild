## 🏮 shepherd

the seat of a behavior's authority. a red lantern hung through the night to walk the crews home.

the shepherd watches over, guides, and protects the crews; it never herds them. it owns the
roadmap, decides what the surbehavior's blueprint answers, posts progress against it, chases what runs behind, and reaches
crews only through the coordinator.

a thin role. the shepherd is an **actor** that composes it with the crafts the seat needs:

| role | lends |
|---|---|
| shepherd | the seat: charter outline, rules, the progress check |
| decomposer | the tasktree the roadmap is made from |
| behaver | the behavior's route |
| dispatcher | the channel to its peers (`phone.text`) |

the authority comes from a **charter granted** for one behavior, by the sponsor
(`briefs/seat/charter.outline.md`).

### skills

- `roadmap.progress.set` - reads each task's route, its crew's seat line, and its pull; posts what moved as a new roadmap content version
- `roadmap.progress.get` - flags each task that runs late, and a stale post, with the ask to send the coordinator. `--when hook.onStop` reminds and never blocks
- `roadmap.pulse` - one whole pulse in one call, no brain: set the progress, redraw the page, get what runs behind, and alarm on each task that owes the shepherd an act
- `roadmap.render.set` - draws the page · `roadmap.render.get` - its url; `--open` shows it · `roadmap.brand.set|get` - its colors, fonts, and logo

### the pulse

the pulse runs on a cadence, every three hours while the behavior is in delivery. one brain's cron
tool is one way to run it, never the only one (`briefs/roadmap/howto.run-a-shepherd-pulse.md`).

### requires

- the **dispatcher** role enrolled in the actor: its `phone.text` is the channel between the shepherd and the coordinator
- `rhx` on the pulse's `PATH` (a cron too), and `gh` logged in, for each pull read
- the consumer wires its stop hook: `rhx roadmap.progress.get --when hook.onStop`. it exits 0 and is quiet on a bad content file; the pulse surfaces a broken tracker
- a **director in the coordinator seat**: a seat, not a role. the shepherd reaches every crew through it (`briefs/seat/define.roles-in-behavior-delivery.md`)

### purpose

a behavior's roadmap has one owner, so the sponsor stops as the router: the shepherd approves each
subbehavior gate that coheres with the approved surbehavior, and the sponsor's next gate is the
shipgate.
