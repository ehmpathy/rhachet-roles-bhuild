# F3 — the timer reads shields on the grove

- **fork:** the caller reads shields and hands candidates to the grove (the design read) · the grove
  timer reads shields itself (the wish: a timer on the grove, no human machine loaded)
- **taken:** both paths share one read. the grove timer reads the prioritizer's plaintext data from
  its own pull; a laptop caller reads its own copy and passes candidates over ssh. a read older than
  a bound counts as unreadable and stops the run
- **rework:** clean. the shield read is one function with one input (where the data sits)
- **confidence:** 65%. unverified that a grove has, or can cheaply keep, a fresh pull of the
  prioritizer data
- **where:** `1.vision.yield.md` .open questions, .what is awkward
- **verdict:** awaits the wisher; not ruled in seed S3
