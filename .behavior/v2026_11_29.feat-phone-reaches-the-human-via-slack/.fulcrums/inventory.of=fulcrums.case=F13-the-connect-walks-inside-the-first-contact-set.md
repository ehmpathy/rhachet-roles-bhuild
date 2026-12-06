# F13 · the connect walks inside the first slack contact set; no new skill

- **fork**: a `phone.slack set` skill for the org's app and token, beside `phone.contacts set` for each address · one verb: `phone.contacts set --address slack://…` walks whatever is not yet in place, the app and token included
- **taken**: one verb. the org never wants a connect for its own sake; it wants a seat to reach someone. so the first contact set walks the app, the token, the exid, and the hello, and each later set walks only what it lacks. zero new skills; the dispatcher's surface stays `phone.text` and `phone.contacts`
- **rework**: clean: a `phone.slack set` later is a thin verb over the same step list
- **confidence**: 65%. an org that wants to check its token with no address in mind has no verb for it; a rerun of any slack contact set does that check
- **where**: case=1, case=2
- **verdict**: overturned by the wisher (S13) → F20. auth (how) and contacts (who) are two concerns; `phone.auth gen` is the guided setup
