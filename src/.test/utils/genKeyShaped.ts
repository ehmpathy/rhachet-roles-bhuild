// each shape split where no part alone reads as a key
const KEY_SHAPED_PARTS = {
  slack: ['xox', 'b-', '1234567890-abcdefghij'],
  aws: ['AK', 'IA', 'ABCDEFGHIJKLMNOP'],
  anthropic: ['sk-', 'ant-api03-abcdefghijklmnopqrstuvwxyz0123'],
  openai: ['sk-', 'proj-abcdefghijklmnopqrstuvwx'],
  privateKey: ['-----BEGIN OPENSSH ', 'PRIVATE KEY-----'],
} as const;

/**
 * .what = a fake credential of a real key's shape, built at runtime
 * .why = a test that proves a key-shaped body is refused needs that shape verbatim. built from
 *        parts here, no key shape sits in source, so the secrets gate never halts on a fake
 *
 * .note = a test whose code never checks a token's shape needs none of this: a plain stand-in
 *         such as `fake-slack-bot-token-test` serves it
 */
export const genKeyShaped = (input: {
  kind: keyof typeof KEY_SHAPED_PARTS;
}): string => KEY_SHAPED_PARTS[input.kind].join('');
