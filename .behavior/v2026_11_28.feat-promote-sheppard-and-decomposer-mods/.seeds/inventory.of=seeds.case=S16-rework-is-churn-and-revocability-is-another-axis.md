# S16 — rework is churn; revoke is another axis

## .said

> clean vs dirty rework is different. rework = code churn. one-way vs two-way is reworkable vs irrevocable. knawmean? ; we should formalize that, cause shepherds care about this most of all

> yeah, so rework and revoke are the two axis;

> and revoke only applies AFTER release

> cause everything is revocable BEFORE release

> negation of same word is not symmetry

> yeah ok one-way two-way is fine

## .settled

- two axes: `rework` is the churn a change costs; `revoke` is whether the call can be taken back at all
- revoke bites only at a release: before a release every call can be taken back
- the pair is `one-way` and `two-way`. a word beside its own negation is not a symmetric pair

## .landed

| where | what |
|---|---|
| F32 | the axes and the moves they pick |
| `ehmpathy/rhachet-roles-bhrain#956` | the axes and the term pair, in the driver |
| `rule.require.name-the-release-that-makes-a-shared-call-one-way` | the shepherd's part |
