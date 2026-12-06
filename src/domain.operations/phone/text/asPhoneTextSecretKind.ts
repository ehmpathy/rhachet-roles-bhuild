/**
 * .what = the kind of the first credential-shaped span in a text, or null when it has none
 * .why = a text to an outside app leaves the grove for good; a seat that pastes a log line with a
 *        token in it must be stopped before a byte leaves, and told what kind it was, never the span
 *
 * .note = each pattern names a real credential shape; a git sha, a pr url, and a uuid pass
 */
export const asPhoneTextSecretKind = (input: { what: string }): string | null =>
  SECRET_SHAPES.find((shape) => shape.pattern.test(input.what))?.kind ?? null;

const SECRET_SHAPES: { kind: string; pattern: RegExp }[] = [
  { kind: 'a slack token', pattern: /\bxox[abposr]-[A-Za-z0-9-]{10,}/ },
  {
    kind: 'a github token',
    pattern: /\b(?:ghp|gho|ghu|ghs|ghr|github_pat)_[A-Za-z0-9_]{20,}/,
  },
  { kind: 'an aws access key', pattern: /\b(?:AKIA|ASIA)[A-Z0-9]{16}\b/ },
  {
    kind: 'an openai or anthropic key',
    pattern: /\bsk-(?:ant-)?[A-Za-z0-9_-]{20,}/,
  },
  { kind: 'a private key', pattern: /-----BEGIN [A-Z ]*PRIVATE KEY-----/ },
  { kind: 'a bearer token', pattern: /\bbearer\s+[A-Za-z0-9._~+/-]{20,}=*/i },
  {
    kind: 'a jwt',
    pattern: /\beyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}/,
  },
];
