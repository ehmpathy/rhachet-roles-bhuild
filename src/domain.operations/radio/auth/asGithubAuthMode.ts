import type { EhmpathSpot } from './EhmpathSpot';

/**
 * .what = cast a raw --auth string to a typed github auth mode
 * .why = one place owns the auth-arg grammar; keeps getGithubTokenByAuthArg a
 *        narrative — callers branch on kind, the regex parse lives here
 */
export const asGithubAuthMode = (input: {
  auth: string;
}):
  | { kind: 'via-keyrack'; owner: string }
  | { kind: 'shx'; command: string }
  | { kind: 'env'; envVar: string }
  | { kind: 'as-human' }
  | { kind: 'as-ambient' }
  | { kind: 'as-ehmpath'; spots: EhmpathSpot[] }
  | { kind: 'unknown'; raw: string } => {
  const { auth } = input;

  // as-ehmpath — the robot token from its spots, in read order: keyrack, then ambient
  if (auth === 'as-ehmpath')
    return { kind: 'as-ehmpath', spots: ['keyrack', 'ambient'] };
  if (auth === 'as-ehmpath-via-keyrack')
    return { kind: 'as-ehmpath', spots: ['keyrack'] };
  if (auth === 'as-ehmpath-via-ambient')
    return { kind: 'as-ehmpath', spots: ['ambient'] };

  // as-robot:via-keyrack(owner) — token from keyrack
  const keyrackMatch = auth.match(/^as-robot:via-keyrack\((.+)\)$/);
  if (keyrackMatch) return { kind: 'via-keyrack', owner: keyrackMatch[1]! };

  // as-robot:shx(command) — token from a shell command
  const shxMatch = auth.match(/^as-robot:shx\((.+)\)$/);
  if (shxMatch) return { kind: 'shx', command: shxMatch[1]! };

  // as-robot:env(VAR) — token from an env var
  const envMatch = auth.match(/^as-robot:env\((.+)\)$/);
  if (envMatch) return { kind: 'env', envVar: envMatch[1]! };

  // as-human — gh cli logged-in session, only where the ambient is not ehmpath
  if (auth === 'as-human') return { kind: 'as-human' };

  // as-ambient — gh cli logged-in session, any identity
  if (auth === 'as-ambient') return { kind: 'as-ambient' };

  // no grammar matched — unrecognized mode
  return { kind: 'unknown', raw: auth };
};
