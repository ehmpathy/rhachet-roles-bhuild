# inventory of seeds

| case | the concept | landed |
|---|---|---|
| S1 | the no-`--auth` default is ambient-first: ehmpath ambient uses its gh login unasked; a human ambient sends as-human | `getGithubTokenByAuthArg` default; F16, F17 |
| S3 | the default tries `as-ehmpath` first on every box, then `as-human`; supersedes S1 | `getGithubTokenByEhmpathFirst`, `--help`; F17 overturned |
| S2 | `as-ambient` sends as the gh login; `as-human` only where the ambient is not ehmpath | `asGithubAuthMode`, `getGithubTokenByAuthArg`, `--help`; F30 |
