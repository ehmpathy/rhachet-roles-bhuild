# howto.run-a-shepherd-pulse

## .what

the shepherd's **pulse**: a check-in on a cadence of every three hours while its behavior is in
delivery. one pulse reads each task at its source, posts what moved, chases what runs behind, and
always sends the coordinator a check-in, so neither seat forgets the roadmap and the coordinator always
has the latest.

## .the cadence

one per behavior, off the hour, so it dies with the shepherd's session or the behavior's term. any
runner of a cadence serves: one brain's cron tool is one way, a system scheduler is another.

```
cadence:  every three hours, off the hour, session-only
prompt:   "shepherd pulse for <route>: run howto.run-a-shepherd-pulse (role shepherd)"
```

start it the pulse delivery starts; end it once the charter's term ends. a runner that expires
(one brain's cron tool expires a repeat after 30 days) must be recreated if the term runs longer.

## .the pulse

1. **read the inbox.** `rhx phone.text get`: each coordinator report since the last pulse
2. **pulse.** `rhx roadmap.pulse`, one call, no brain:
   - reads each task's `tree: { repo, branch }` at the git server: one `ls-remote` and one pull list
     per repo; a head unmoved since the last pulse is kept, never fetched again
   - posts a new roadmap content version when a stone, a seat line, a pull status, or a cite of a retired
     slug moved, or on the first whole read of a day, and renders that version alone
   - alarms on each task that owes the shepherd an act. each alarm is one noun and its status:
     - the shepherd's own move: `approval-owed` · `review-owed` · `feedback-unread` (a new item on a
       pull from the sponsor or any reviewer; bots and the logins in env `SHEPHERD_CREW_LOGINS`
       skipped) · `merge-unread` (once per merged head)
     - a task that is stuck: `route-blocked` · `route-idle` · `checks-red` · `slugs-retired` ·
       `upstream-stalled` · `merge-premature`
     - a phase that slipped: `start-late` · `shippable-late` · `release-late`
   - prints only the alarms new since the last pulse; exit 0 = no act owed, stop here after step 6
3. **act on each new alarm**, in the order printed: least buffer left first
   (`rule.require.rank-a-slip-by-the-buffer-left`). by its kind:
   - `approval-owed`: read the stone (a vision, a blueprint, any other) against the surbehavior;
     authorize it, or name the drift and its fix, to the coordinator; it gets the approval typed
     (`rule.forbid.subbehavior-gates-parked-on-the-sponsor`). read the crew's open fulcrums too: rule each one
     the surbehavior's blueprint answers (`rule.forbid.crew-fulcrums-left-unruled`); where one is one-way and other
     crews share it, name the release that settles it
     (`rule.require.name-the-release-that-makes-a-shared-call-one-way`)
   - `review-owed`: first-pass the pull against its task and seams, and against the architect rules
     line by line (`rule.require.review-a-pull-against-the-architecture-not-only-the-blueprint`); list its
     followups in the pass (`rule.always.track-the-followups-of-each-landed-pull`)
   - `feedback-unread`: absorb each item (`rule.require.absorb-each-review-lesson-into-the-blueprint`;
     its forbid peer `rule.forbid.ruglosses`; the root `catalog.of=rug.review-defect._.md`). read the
     pull's comments, reviews, and issue comments by `gh api --method GET`, never a crew report. the
     builder crew is the first pass on each item: read its answer on the thread and converge with it;
     a contrast goes to the reviewer through the coordinator only where the roadmap or a seam shows
     a defect the crew cannot see. what touches the blueprint is absorbed there first, then into the
     tasks it touches; a followup is posted on the pull for the reviewer to pick, as one proposal
     (`rule.require.a-followup-is-one-explicit-proposal`) before any task is minted
   - `merge-unread`: read its last head and its review threads, absorb as above, post the merge on its
     line in the execution yield, and add each followup it left as a task
   - `upstream-stalled`: text the coordinator that pulse, again each day it stands, buffer or not
     (`rule.require.chase-a-stalled-upstream-task-each-pulse`)
   - `merge-premature`: tell the coordinator the dependent cannot merge first, and that the queue reads its
     upstream task first
   - `route-blocked` · `route-idle` · `checks-red` · `slugs-retired`: one ask to the coordinator
     (`rule.require.chase-what-runs-behind`)
   - `start-late` · `shippable-late` · `release-late`: the same, with the ask
     `rhx roadmap.progress.get` prints
   - a merge or release the pull cannot read → its line in the execution yield, and `progress`
     plus `meta.asOf` in a new content version; render it
4. **chase what is new, and each stall daily.** a stall or a slip alarms again each day it stands,
   whatever its buffer: ask again, with what changed or "naught moved". any other alarm already
   raised with no new fact gets no new ask;
   `rhx roadmap.pulse --all` shows the whole list when a full read is owed
5. **check.** a stale post (`rhx roadmap.progress.get`) means a read of step 2 did not land, never a quiet fleet: a day whose reads all land is posted, moved
   or not. read the 🟡 lines of the pulse for the fault
6. **check in, always.** `rhx roadmap.progress.get --as checkin` prints one text: the live day,
   where the critical path stands, what runs behind, and an ask for any status the shepherd lacks.
   send it to the coordinator every pulse, flagged or not
7. **re-cut** if the critical path slipped past its buffer: new live day, posted. a re-cut can pull
   a release earlier, so read each open `one-way at <task>` again
8. **report** to the sponsor only what moved: each shipgate, and each open question as a flag with your
   pick

## .the test

> **"after this pulse, does the yield say what is true right now, and has the coordinator heard
> the latest from me?"**
