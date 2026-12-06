# F12 · a reply threads by the exid on the out record

- **fork**: no thread (every slack text a fresh dm) · `--re` posts in the thread, by the `ts` slack gave the text it answers, kept as a new `exid` field on `PhoneTextRecord`
- **taken**: the thread. a thread is a reply (S8), and `--re` is the phone's reply. the record gains one nullable field, `exid`: the id the far end gave this copy (slack's `ts`), null on the tree inbox and on any copy slack never answered. the record sits in the self-ignored cache, so a `ts` (a clock-shaped value) never lands in a tracked file
- **the exid's shape**: a post to a member id answers with the dm's own channel id (`D…`) and the post's `ts`; a thread reply must name that `D…` channel with `thread_ts`. so the exid keeps both, as slack returned them. a `D…` id is not the member id the wish binds to the keyrack, and it sits only in the untracked cache, never printed
- **rework**: clean: one field, one lookup; with no field, `--re` to a slack text would post fresh
- **confidence**: 80%. a `--re` to a text with no exid is refused rather than posted fresh; a fresh post could read as a new topic, so the seat chooses
- **where**: case=4
