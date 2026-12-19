/**
 * .what = the name of the auth a radio send uses when no --auth is given
 * .why = one home for the default's name, so the output that names it to a reader and the
 *        help that explains it can never drift apart
 *
 * .note = a name, not an --auth value: the default is ehmpath-first on every box,
 *         coalesce(as-ehmpath, as-human), and getGithubTokenByEhmpathFirst holds its logic
 */
export const RADIO_AUTH_DEFAULT = 'ehmpath-first';
