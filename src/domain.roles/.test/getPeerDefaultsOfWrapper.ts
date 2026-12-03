import { readFileSync } from 'fs';

/**
 * .what = the `--peer-default` values in the text of a peer check wrapper
 */
const asPeerDefaultsOfWrapperText = (input: { text: string }): string[] =>
  [...input.text.matchAll(/--peer-default (\S+)/g)].flatMap((match) =>
    match[1] ? [match[1]] : [],
  );

/**
 * .what = the `--peer-default` values a role's `<role>.peer.check.sh` wrapper passes
 * .why  = the wrapper holds a copy of the role's declared peers, so a bare hand
 *         run checks them; each suite ties this copy to `PEERS_OF_<ROLE>`, so the
 *         two can never drift apart
 */
export const getPeerDefaultsOfWrapper = (input: { path: string }): string[] =>
  asPeerDefaultsOfWrapperText({ text: readFileSync(input.path, 'utf8') });
