# tactic.quarantine-wasteful-pavement-until-earned

> **a tool that costs more than it gains goes into quarantine: off, its wire kept. it returns one tool at a time, each with a budget, a measure, and a proof that it meets the budget.**

pavement = any hook, skill, daemon, cron, or brief a seat runs or boots.

## .why

guards pile up because each was added to cure a single miss, and none was ever priced. the sum crushes the grove: a load past the core count, a guard that takes a minute at each stop, and pretool guards that burn cpu all hour. when every seat pays for a tool on every call, a tool that saves no seat any work is pure loss. to fix tools one at a time while all of them still run never catches up. stop them all, then let each one earn its way back.

## .the moves

1. **quarantine**: move the wire aside and keep it whole. each kind goes to its own home: one for hooks (manifest rows, settings blocks), one for skills (a marker file the skill reads, then refuses with exit 2 and names the reason), daemons and crons stopped through their paved verb. delete naught
2. **measure**: read the price of each quarantined tool from its ledger (wall, cpu, tokens per run, and how often it runs). no ledger → the tool's first act on return is to get one
3. **return one at a time**: the tool with the most gain per unit of cost returns first. each return holds a budget line (wall ms, cpu ms, and tokens where measured), a reason it earns its place, and a ledger read under load that proves it meets the line
4. **a tool past its line goes back into quarantine** (a hook is skipped, a daemon or cron is killed, a skill is refused at invoke) and reminds its owner at each stop, the same way boot budget does, until it is cured or retired
5. **a tool no one asks back for after a week** is retired. a tool that keeps a seat from one miss is a bandaid; the cure for that miss belongs at its root

## .the test

> **can I name what this tool saves, what it costs per call, and the ledger line that shows it within budget?**

no → it stays in quarantine.

## .enforcement

- a tool returned with no budget line or no measure = **blocker**
- more than one tool returned at once, so no single cost can be read = **blocker**
- a wire deleted in place of quarantined = **blocker**

## .see also

- `rule.forbid.userpromptsubmit-hooks.md`: the hook kind this tactic does not let back at all

---

written by human + beaver 🦫
