# research.subdomain=clearance

read on 2026-12-29 via headful browser (session ghost-clearance); each url below was opened and read as page text.

## 1. what the giants agree on

- decide at the seat that has the information, and tell the seat above what you intend, never ask it for leave
- keep the call-up path for the one-way door; settle each two-way door at the lowest seat that can
- a queue of decision requests is the cost, not the safety
- one named decider per call
- the one who clears a jam serves the crew; it removes the block and never takes the work

## 2. the table

| giant | source | lesson | converges with | contrast | verdict |
|---|---|---|---|---|---|
| Toyota andon, jidoka | https://en.wikipedia.org/wiki/Andon_(manufacturing) and https://en.wikipedia.org/wiki/Jidoka | the worker who sees a fault signals at once; the first pull asks for help, the line stops only if the lead cannot fix it; steps are detect, stop, fix, find root cause | `rule.require.chase-what-runs-behind`, `rule.forbid.silent-slips` | ours is a pulse every three hours that the shepherd pulls; andon is pushed by the crew in the moment; we lack the root-cause step | adapt |
| mission command, Auftragstaktik | https://en.wikipedia.org/wiki/Mission-type_tactics | a superior gives the objective, the intent, and the means; the method is the subordinate's; doctrine lists shared grasp, a clear intent, disciplined initiative, prudent risk | `rule.require.shepherd-decides-what-the-plan-answers`, `rule.forbid.escalate-what-the-plan-answers` | the plan plays the role of intent; we only license a decision where the plan answers, while doctrine also licenses initiative where the intent is clear but the plan is silent | adapt |
| Marquet, intent-based leadership | https://davidmarquet.com/ | with intent the default is action absent a veto; with permission the default is stasis absent approval; "I intend to" is level 5 | `rule.forbid.subbehavior-gates-parked-on-the-sponsor`, `rule.forbid.crew-fulcrums-left-unruled` | we have no "I intend to" form: the shepherd decides but need not say what it will do before it does | adopt |
| Bezos, one-way and two-way doors | https://www.sec.gov/Archives/edgar/data/1018724/000119312516530910/d168744dex991.htm | type 1 calls are slow and consulted; type 2 calls are quick, by a small group or one judge; a large org errs by use of the heavy process on type 2 | `rule.require.shepherd-decides-what-the-plan-answers`, `rule.forbid.ask-a-rebase-before-review` | no rule sorts a call by door; a plan-answered one-way call (a release, an infra grant) is ours to decide "now" | adopt |
| DACI, RACI | https://www.atlassian.com/team-playbook/plays/daci and https://en.wikipedia.org/wiki/Responsibility_assignment_matrix | one approver ("yes: one!"); contributors recommend and have a voice but no vote; accountable is one party | `rule.require.shepherd-decides-what-the-plan-answers`, `define.shepherd-behavior` (what the shepherd owns) | no rule makes the ask-up carry a recommendation; the sponsor's list has no named approver per call | adapt |
| RAPID (Bain) | https://www.bain.com/insights/rapid-tool-to-clarify-decision-accountability/ | page blocked by a bot check ("Just a moment..."); no text read | none | no read; cite none | ignore |
| Scrum Master, servant leader | https://scrumguides.org/scrum-guide.html | the Scrum Master is accountable for team effect and "causes the removal of impediments"; true leaders who serve | `philosophy.the-shepherd-clears-the-way`, `rule.forbid.shepherd-moves-a-crew` | the Scrum Master has a duty to cause removal; ours leans on the coordinator, so removal is by ask, with no check that the ask landed | adapt |
| SAFe principle 9, decentralize decisions (a Reinertsen line) | https://framework.scaledagile.com/decentralize-decision-making | when managers must give input on most calls, a queue of requests blocks progress; knowledge workers own the local data | `rule.forbid.subbehavior-gates-parked-on-the-sponsor`, `rule.require.review-each-pull-the-pulse-it-is-owed` | a three-hour pulse is a cap on queue age at the shepherd; no rule bounds how long a call may sit with the shepherd itself | adapt |
| span of control | https://en.wikipedia.org/wiki/Span_of_control | no sound theory of an optimum; it depends on tech, function, and skill; self-directed teams make the concept less key | `rule.require.shepherd-guides-through-the-coordinator` | one coordinator is one point of contact, with no cap on the crews behind it | ignore |
| Google SRE, incident command | https://sre.google/sre-book/managing-incidents/ | the commander delegates what load exceeds; removes roadblocks; only the ops group changes the system | `rule.forbid.shepherd-moves-a-crew`, `rule.require.shepherd-guides-through-the-coordinator` | a commander keeps every role not yet handed off; ours may not take a role | adopt |
| theory of constraints | https://en.wikipedia.org/wiki/Theory_of_constraints | identify the constraint, exploit it, subordinate all else to it, then elevate it; if broken, go back to step 1 | `rule.require.chase-a-stalled-upstream-part-each-tick`, `philosophy.the-shepherd-clears-the-way` | we chase the stall; we do not name the one constraint nor subordinate other asks to it | adapt |
| escalation policy | https://www.atlassian.com/incident-management/on-call/escalation-policies | opened; only the outline read (what is an escalation policy, the escalation matrix, good practices); no claim drawn | none | none | ignore |

## 3. gaps

- `rule.require.name-the-door-of-a-call`: sort each open call as one-way or two-way before it is settled or sent up
- `rule.require.settle-a-two-way-door-the-plan-is-silent-on`: a reversible call the plan does not answer is still the shepherd's, with the intent told to the coordinator
- `rule.require.tell-the-intent-with-the-decision`: each decision is posted as "I intend to X because plan line Y", so a veto window exists
- `rule.require.carry-a-recommendation-up`: a call sent to the sponsor names the options and the shepherd's pick, so the sponsor only approves
- `rule.require.one-decider-per-call`: each call on the sponsor's list names one approver; a list with two names is a stall
- `rule.require.age-bound-on-the-shepherd-queue`: no call sits with the shepherd past one pulse; an aged call is settled or sent up with a reason
- `rule.require.accept-a-crew-stop-signal`: a crew may signal a jam between pulses, and the signal reaches the shepherd at once; the first signal asks for help, it does not stop
- `rule.require.record-the-cause-of-a-cleared-jam`: after the fix, write why the jam formed and what stops a repeat (the jidoka step four)
- `rule.require.name-the-constraint-each-pulse`: the one task that caps the throughput of the plan is named, and other asks bend to it
- `rule.require.confirm-the-ask-landed`: an ask to the coordinator is closed when the block lifts, not when it is sent

## 4. defects

- `rule.require.shepherd-decides-what-the-plan-answers` says decide "now" with no check on the door; Bezos says a one-way call needs consultation and a slow, careful path; a plan-answered one-way call (a release, a grant, a rename of a public term) can bind the sponsor with no word. fix: add a door check; a plan-answered one-way call is told to the sponsor before it is done, never asked.
- `rule.forbid.escalate-what-the-plan-answers` is scoped to the plan alone; Marquet and mission command license action in the intent too, and the two-way door covers the plan-silent call; as written, a silent plan sends every call up, which is the queue SAFe warns of. fix: widen the scope to "what the plan or its intent answers, and a two-way door".
- `rule.require.review-each-pull-the-pulse-it-is-owed` has a floor of one pulse (three hours) of wait per pull; SAFe principle 9 and Marquet price the wait as the cost; a pull open and green could be read at once. mild; ask only if the pulse has no event trigger.
- `rule.require.shepherd-guides-through-the-coordinator` is sound by the SRE text (only ops change the system); one risk: the mission-type page cites a study of WWII divisions where better radio brought close supervision in place of initiative; a shepherd that guides by every ask can drift to the same. fix: bound the asks by the intent in the plan.
- `rule.forbid.crew-reds-on-the-sponsor-list` has no counter-rule for a red that is the sponsor's; andon says the signal goes to the one who can fix it. low; note only.

## 5. source notes

- opened and read: Wikipedia Andon, Jidoka, Mission-type tactics, Span of control, Theory of constraints, Responsibility assignment matrix, Servant leadership; Marquet site; Atlassian DACI and escalation pages; SRE book incident chapter; Scrum Guide; SAFe principle 9 (a login wall cut the page after its intro)
- failed: lean.org andon page, error `net::ERR_INVALID_AUTH_CREDENTIALS` at goto; Bain RAPID page, a bot check; Wikipedia Marquet and Reinertsen pages, opened but no keyword text matched
- the Reinertsen link is by the SAFe page, which is a derived source; the text read shows the queue claim, not his name
