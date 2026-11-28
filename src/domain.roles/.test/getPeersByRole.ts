/**
 * .what = the peers each role declares, read from the `--peer <repo>/<role>`
 *         args of its onBoot hooks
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
}): Record<string, { repo: string; role: string }[]> =>
  Object.fromEntries(
    input.roles
      .map((role) => ({
        slug: role.slug,
        peers: (role.hooks?.onBrain?.onBoot ?? []).flatMap((hook) =>
          [
            ...hook.command.matchAll(
              /--peer ([a-z][a-z0-9-]*)\/([a-z][a-z0-9-]*)/g,
            ),
          ].map((match) => ({ repo: match[1]!, role: match[2]! })),
        ),
      }))
      .filter(({ peers }) => peers.length > 0)
      .map(({ slug, peers }) => [slug, peers]),
  );
