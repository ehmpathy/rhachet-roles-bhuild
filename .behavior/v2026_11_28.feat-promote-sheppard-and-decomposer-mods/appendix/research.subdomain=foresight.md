# research.subdomain=foresight

date: 2026-12-29. method: pages opened in the ghost browser (playwright), read as page text. a page that failed is named at the end.

## 1. what the giants agree on

- a plan fails in the queue and the buffer, not in the task: watch the rate of drain and the age of open work, and act on the trend before the date is missed.
- the record must be read from the source of the work, and a red must be said early; a green that hides red is the one failure all of them name.

## 2. the lessons

| giant | source (opened) | lesson in one line | our rule it converges with | where it contrasts | verdict |
|---|---|---|---|---|---|
| Goldratt, critical chain | https://en.wikipedia.org/wiki/Critical_chain_project_management | track the rate buffer is consumed against project progress (a fever chart), not each task against its date | `rule.forbid.unposted-progress` (one view of delivery against the plan) | gap: our alarms test each task; no plan-level rate of slip | adapt |
| Reinertsen, queues and cost of delay | https://en.wikipedia.org/wiki/Cost_of_delay | quantify the cost of delay; intuition of it differs by 50 to 1 and queues are the hidden cost | philosophy: "each hour of the wait adds to the pile" | gap: no rule ranks the chase by cost of delay per task | adapt |
| Little (queue law) | https://en.wikipedia.org/wiki/Little%27s_law | open work equals arrival rate times wait time; more open work means a longer wait, whatever the order | `rule.require.chase-what-runs-behind` (peer, not in this catalog) | gap: no cap or count on open tasks per crew | adapt |
| Kanban flow, work item age | https://agilefever.com/kanban-work-item-aging/ | read the age of each open item against percentile lines of finished work; act at the 70th, escalate past the 85th | alarm kind `no push since` with a fixed `idleDays` | contrast: one fixed idle cut for all tasks, not a percentile from our own history | adapt |
| Yeret, aged work in flight | https://www.scrum.org/resources/blog/detecting-flow-issues-using-predictive-cycle-time-charts-origin-kanbanflow-work-item-aging-metric | a cycle time chart finds the exception too late, since the action is over; read the open items | `getStallReason`: read the route and the pr, not the hand line | none; it agrees | adopt |
| Weick and Sutcliffe, HRO | https://en.wikipedia.org/wiki/High_reliability_organization | preoccupation with failure, reluctance to simplify, sensitivity to operations: attend to small signs at the front line | `rule.forbid.order-a-wait-unread`; `rule.forbid.unposted-progress` (read at the source, not a screen) | gap: our rules guard three facts; no rule asks for a scan of weak signals | adopt |
| Klein, pre-mortem | https://en.wikipedia.org/wiki/Pre-mortem | assume the plan failed, then list why, before the work; frees doubt to speak | `rule.forbid.order-a-wait-unread` (the check of what each pr carries) | gap: the check fires on a wait; no pre-mortem on a whole route at start | adapt |
| PERT and CPM | https://en.wikipedia.org/wiki/Program_evaluation_and_review_technique | find the critical path and the slack; a task off the path may slip, a task on it may not | `getDependencyAlarms` (a stall that blocks its dependents) | contrast: we alarm on a stall with any dependent, not on zero slack | adapt |
| Google SRE, alerts | https://sre.google/workbook/alerting-on-slos/ | alert on burn rate of the error budget, so a slow bleed is seen with high precision and short detect time | alarms that name only tasks that owe an act | gap: no burn rate of a delivery budget; our idle cut can miss a slow bleed | adapt |
| Google SRE, symptoms | https://sre.google/sre-book/monitoring-distributed-systems/ | page on a clear, simple, robust symptom; keep a cause for the dashboard | alarm kinds each carry one act | none; it agrees | adopt |
| DORA | https://en.wikipedia.org/wiki/DevOps_Research_and_Assessment | lead time, deploy rate, failure rate, recovery time; the team warns against use to rank teams | `rule.require.post-progress-against-the-plan` (evidence per line) | contrast: a lead time per task is a signal, a lead time per crew is a risk | adapt |
| Cone of uncertainty | https://en.wikipedia.org/wiki/Cone_of_uncertainty | an early estimate is off by up to 4x either way; the range shrinks only with decisions and work | `rule.require.post-progress-against-the-plan` (done, inflight, blocked) | gap: a line has no range and no re-estimate cue | adapt |
| watermelon effect | https://drdpaulsmith.com/writing/watermelon-effect/ | status stays green after the work turns red, so the gap widens unseen and lands as a shock | `rule.forbid.unposted-progress`; `rule.forbid.silent-slips` (named in philosophy) | contrast: severity of an unposted change is `nitpick` | adopt |
| watermelon, cause | https://www.cultivatednotes.com/watermelon-reporting/ | a colour is a judgement; a red is hidden when truth is made costly | evidence per line in `rule.require.post-progress-against-the-plan` | gap: no rule makes a red safe to say | adapt |

## 3. gaps

- `rule.require.track-the-buffer-of-the-route` : the shepherd reads the share of slack used against the share of tasks landed, and posts the rate, not only the task lines (Goldratt, SRE burn rate).
- `rule.require.rank-the-chase-by-delay-cost` : when two tasks run behind, chase first the one whose delay costs more per day, and say the cost on the line (Reinertsen).
- `rule.require.read-the-age-of-each-open-task` : each open task shows its age since start, with a cut from the percentile of landed tasks, not a fixed day count (Kanban, Vacanti, Yeret).
- `rule.require.name-the-float-of-each-task` : a stall is ranked by slack; zero slack is a jam, slack left is a watch (PERT, CPM).
- `rule.require.run-a-premortem-at-route-start` : before the first chase, list how the route fails, and add each cause as a task or a watch (Klein).
- `rule.forbid.unbound-open-work` : a crew with more open tasks than it can finish gets an ask to the coordinator to cut, since wait rises with open work (Little, Kanban).
- `rule.require.post-a-range-not-a-date` : an eta on a line is a range with its basis, and it is re-read at each gate (cone of uncertainty).
- `rule.require.make-a-red-safe-to-say` : the first word to the sponsor sets how a red is said and received, so a slip is said at once (watermelon sources, HRO).
- `rule.require.scan-weak-signals-each-pulse` : read the quiet signs (a stale push, a thread with no reply, a gate that moved) before they fire an alarm (Weick, Sutcliffe).

## 4. defects

- severity split: `rule.require.post-progress-against-the-plan` is `nitpick` for a change known and not posted, and `rule.forbid.unposted-progress` is `blocker` for a yield that contradicts what was sent or read; one fact (a known change absent from the yield) gets two grades.
  - evidence: the watermelon sources say the harm is the gap that widens unseen, so a known change left unposted is the first step of the same harm; a `nitpick` invites the delay.
  - cure: grade a known change left unposted past the pulse as `blocker`, or name the cut (same pulse = nitpick, next pulse = blocker).
- fixed idle cut: the alarm kind `no push since` uses one `idleDays` for every task.
  - evidence: Kanban age practice (agilefever, Yeret) sets the cut from the percentile of landed tasks, and SRE sets alerts by burn rate; a fixed cut misses a slow bleed and fires on a task that is long by nature.
  - cure: derive the cut from landed tasks of the same kind; keep the fixed cut as a floor.
- edge alarm without float: `getDependencyAlarms` alarms any stall with an open dependent.
  - evidence: PERT and CPM rank by slack; a stall on a path with slack is a watch, and an alarm on all of them risks the alert fatigue SRE warns of ("simple to understand and represent a clear failure").
  - cure: add a slack field to the alarm key, and fire on zero slack first.
- followup rule is event-led: `rule.always.track-the-followups-of-each-landed-pull` fires "the turn it merges".
  - evidence: Yeret says an after-the-fact read finds the exception too late; the rule's own first-pass cue is the cure, but the enforcement text grades only the merged case.
  - cure: grade a followup missed at first-pass as a `nitpick` too, so the early read is rewarded.
- no defect found in `rule.forbid.order-a-wait-unread`: HRO "reluctance to simplify" and the pre-mortem agree with its test.

## 5. the browser trail

- opened and read: the 13 urls above, by playbook under `.temp/ghost-foresight/` (the action shape is `export const action = async ({ page })`, which differs from the brief's `export default`).
- failed: https://hbr.org/2007/09/performing-a-project-premortem returned "Temporarily Offline"; https://www.oreilly.com/library/view/hbr-guide-to/9781422143339/OEBPS/Text/07.html returned "Access Denied". the Klein source cited is the Wikipedia page, which names the 2007 HBR article.
- failed: https://en.wikipedia.org/wiki/Watermelon_effect has no article; the watermelon sources are two practice posts, not peer research. no study with data was opened.
- not opened: a primary text by Goldratt, Reinertsen, or Weick; those lessons are read through reference pages.
