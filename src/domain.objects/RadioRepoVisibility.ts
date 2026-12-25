/**
 * .what = whether a target repo's text is world-readable, as github reports it
 * .why = a task text sent to a public repo cannot be taken back, so the push gate must know
 *        the target's visibility before it sends
 *
 * .note = public   = world-readable; a text push owes a promise
 *         private  = readable by members only
 *         internal = readable by the org's enterprise only
 * .note = a closed set with no "unknown": a repo is public or it is not. a read that fails is a
 *         fault of our own call (its login, its network), never a state of the repo
 */
type RadioRepoVisibility = 'public' | 'private' | 'internal';

export type { RadioRepoVisibility };
