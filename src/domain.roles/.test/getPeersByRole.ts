/**
 * .what = the peers one onBoot hook command names, as its `--peer <repo>/<role>` args
 */
const asPeersOfHookCommand = (input: {
  command: string;
}): { repo: string; role: string }[] =>
  [
    ...input.command.matchAll(/--peer ([a-z][a-z0-9-]*)\/([a-z][a-z0-9-]*)/g),
  ].flatMap(([, repo, role]) => (repo && role ? [{ repo, role }] : []));

/**
 * .what = the peers one role declares, across all its onBoot hooks
 */
const getPeersOfRole = (input: {
  role: { hooks?: { onBrain?: { onBoot?: { command: string }[] } } };
}): { repo: string; role: string }[] =>
  (input.role.hooks?.onBrain?.onBoot ?? []).flatMap((hook) =>
    asPeersOfHookCommand({ command: hook.command }),
  );

/**
 * .what = the peers each role declares, read from the `--peer <repo>/<role>`
 *         args of its onBoot hooks; a role that names no peer is left out
 * .why  = a role declares its peers once (`PEERS_OF_<ROLE>`), and
 *         `asPeerCheckHook` derives the hook from them. a clamp that reads the
 *         bound hook grades what a consumer's boot will run, so the declaration
 *         and the boot cannot part
 */
export const getPeersByRole = (input: {
  roles: {
    slug: string;
    hooks?: { onBrain?: { onBoot?: { command: string }[] } };
  }[];
}): Record<string, { repo: string; role: string }[]> => {
  // read each role's peers
  const peersOfEach = input.roles.map((role) => ({
    slug: role.slug,
    peers: getPeersOfRole({ role }),
  }));

  // key the roles that name any peer by slug
  return Object.fromEntries(
    peersOfEach
      .filter(({ peers }) => peers.length > 0)
      .map(({ slug, peers }) => [slug, peers]),
  );
};
