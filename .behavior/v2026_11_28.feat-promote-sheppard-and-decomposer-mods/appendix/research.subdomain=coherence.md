# research.subdomain=coherence

read date: 2026-12-29. each url was opened in a headful ghost session (`ghost-coherence`) and read via a playbook that returned page text. no plain fetch used.

## 1. what the giants agree on

- one mind, one vocabulary, one home per fact: a system stays true when one steward guards its concept, each name means one sense in one context, and each fact has one authoritative place.
- a drift is caught by a check that runs on each change, not by a memory of the rule.
- a lesson that has no owner, no check, and no home in the record does not propagate; it recurs.
- a change to a contract is read from the consumer side, and a record keeps a trace from the why to the what.

## 2. giants against our rules

| giant | source url | the lesson in one line | our rule it converges with | where it contrasts | verdict |
|---|---|---|---|---|---|
| Fred Brooks, conceptual integrity | https://en.wikipedia.org/wiki/The_Mythical_Man-Month | a system needs one chief architect or a very small team to keep one vision; a novel idea that does not fit is left out | `rule.forbid.pass-a-pr-that-fits-a-wrong-plan`, `rule.require.review-a-pr-against-the-architecture-not-only-the-plan` | gap: no rule names the shepherd as the one voice of the plan; Brooks also says a good idea that does not fit is cut, we only say a settled call moves by argument | adapt |
| Conway, and the inverse Conway maneuver | https://martinfowler.com/bliki/ConwaysLaw.html | a design copies the talk lines of the crews; shape the crews to get the design, in small steps, with feedback | `rule.require.review-the-seams-between-tasks`, `rule.forbid.review-a-task-in-isolation` | gap: a seam between tasks is where two crews meet; we read it at review but never ask if the cut of the tasks matches the cut of the code | adapt |
| Evans, bounded context and ubiquitous language | https://martinfowler.com/bliki/BoundedContext.html and https://martinfowler.com/bliki/UbiquitousLanguage.html | a vocabulary is rigorous within one context; the same word in two contexts may differ, so name the border; software copes badly with ambiguity | `rule.require.ground-each-contract-in-the-extant-domain`, `rule.require.verdicts-read-one-way`, `rule.forbid.ambiguous-followups` | gap: we guard ambiguity in a message, but have no glossary rule for a shared name across tasks; the seam rule reads "names what another names" but never says to align the name | adopt |
| Parnas, information hide | https://en.wikipedia.org/wiki/Information_h%69ding | a module keeps a design choice behind a stable interface; the concept dates to 1972 | `rule.forbid.caller-picks-a-membership-the-gateway-derives` | converges strongly: the gateway derives, the caller never picks. no rule yet for a field that leaks an inner choice | adapt |
| Neal Ford, fitness functions | https://www.thoughtworks.com/insights/articles/fitness-function-driven-development | a fitness function is a test of an architectural aim; it gives continuous feedback as the work proceeds, not after | `rule.require.carry-each-review-law-to-every-task`, `rule.require.test-each-seed-against-the-laws` | contrast: our laws are briefs and a read by the shepherd; Ford says make the law a check that runs by itself | adopt |
| Hunt and Thomas, DRY and a single source of truth | https://en.wikipedia.org/wiki/Don%27t_repeat_yourself | every piece of knowledge has one unambiguous, authoritative representation; a change in one place stays in sync | `rule.require.enbrief-each-lesson` (cite the crew's, never twin it), `rule.require.sweep-old-ids-on-a-recut` | converges on lessons; gap: the same claim is true of scope, names, and ids in the roadmap, which a recut sweep fixes only after a drift | adopt |
| ADR and decision logs | https://adr.github.io/ and https://adr.github.io/madr/ | an ADR captures one decision and its why; a status field (proposed, accepted, deprecated, superseded by a later ADR) and a date keep the log true | `rule.forbid.reopen-a-settled-call-without-an-argument`, `rule.forbid.dated-log-in-a-roadmap-header`, `rule.forbid.stale-records-after-a-recut` | contrast: we ban a dated log in the header; ADR keeps date and status per decision. both agree the header says current truth; the log of why lives apart | adapt |
| Traceability and change-impact analysis | https://en.wikipedia.org/wiki/Requirements_traceability and https://en.wikipedia.org/wiki/Change_impact_analysis | trace a product to its predecessor and successor; analyze what a change touches before it lands | `rule.require.sweep-old-ids-on-a-recut`, `rule.require.carry-each-review-law-to-every-task` | gap: our sweep runs after the recut; the giants list the impact first. no link from a law back to the review that taught it | adopt |
| Google eng practices, code review | https://google.github.io/eng-practices/review/reviewer/look%69ng-for.html and https://google.github.io/eng-practices/review/reviewer/standard.html | design is the first read: does it fit the system, does it belong here, is now the time; approve once code health improves, even if not perfect | `rule.require.review-a-pr-against-the-architecture-not-only-the-plan`, `rule.require.absorb-each-review-lesson-into-the-blueprint` | tension: our rugloss asks each lesson into the blueprint at once; Google says seek continuous improvement and weigh forward progress. our test "touches the blueprint" is the right filter | adapt |
| Consumer-driven contracts, Pact and schema compat | https://martinfowler.com/articles/consumerDrivenContracts.html, https://docs.pact.io/, https://docs.confluent.io/platform/current/schema-registry/fundamentals/schema-evolution.html | the consumer says what it uses; only that is tested; a schema change is backward, forward, or full compatible, checked against prior versions | `rule.forbid.tests-released-apart-from-their-mechanism`, `rule.require.ground-each-contract-in-the-extant-domain` | gap: we ground a field in the domain, but never check a field change against its consumers or prior versions | adopt |
| Blameless postmortem, action items | https://sre.google/sre-book/postmortem-culture/ | without a formal process to learn from an incident, it recurs without end; the cost of failure is education | `rule.forbid.ruglosses`, `rule.require.enbrief-each-lesson` | converges on the aim; gap: the SRE book pairs each lesson with a tracked action item and an owner; we say "past one pulse with no disposition" but name no owner or close | adapt |

## 3. gaps

- `rule.require.name-the-keeper-of-the-plan`: one seat (the shepherd) speaks for the whole plan; a crew never rewrites a shared claim alone (Brooks).
- `rule.require.align-a-shared-name-across-tasks`: when two tasks name one concept, the roadmap keeps one term for it, with its context (Evans).
- `rule.require.read-the-cut-against-the-seams`: when a seam recurs in review, ask if the task cut matches the code cut (Conway).
- `rule.require.make-each-law-a-check`: a review law that can run as a lint, a test, or a grep becomes one, and the brief cites it (Ford).
- `rule.require.one-home-per-claim`: each plan claim (scope, name, id, law) lives once; every other record cites it (DRY).
- `rule.require.trace-each-law-to-its-review`: each law in `.laws/` cites the review that taught it, and each task cites the laws it meets (traceability).
- `rule.require.list-the-impact-before-a-recut`: a recut first lists each record it touches, then sweeps (impact analysis).
- `rule.require.each-lesson-has-an-owner-and-a-close`: a lesson with a disposition names who acts and how the shepherd sees it closed (SRE action item).
- `rule.require.retire-a-call-by-supersede`: a settled call that moves is marked superseded with a pointer to the new call, with a date (ADR).
- `rule.require.check-a-contract-change-against-its-consumers`: a field change is read as backward, forward, or full compatible against each task that reads it (CDC, schema).
- `rule.forbid.a-field-that-leaks-an-inner-choice`: a contract never exposes a choice the owner may change (Parnas).

## 4. defects

- no rule is contradicted outright; three tensions need a text fix.
- `rule.forbid.dated-log-in-a-roadmap-header` vs ADR: ADR keeps a date and a status per decision. the rule is right for a header; it must say that a decision record outside the header may carry date and status.
- `rule.forbid.stale-records-after-a-recut` vs ADR: a superseded record is not stale if it says "superseded by". the rule should say a record that names the old shape must mark itself retired, or be swept.
- `rule.forbid.ruglosses` ("goes into the roadmap at once") vs Google standard: the reviewer weighs progress against polish. the rule is safe only because of its filter (a lesson that touches the blueprint); say so plain: a style nit is not a lesson.
- `rule.forbid.reopen-a-settled-call-without-an-argument` agrees with ADR (a new ADR supersedes), but names no record of the argument; the gap `rule.require.retire-a-call-by-supersede` closes it.
- Google comment guide (https://google.github.io/eng-practices/review/reviewer/comments.html) says explain the reason in a comment; our `rule.require.a-followup-is-one-explicit-proposal` has before, after, and the act, but no why. consider add a why line.
