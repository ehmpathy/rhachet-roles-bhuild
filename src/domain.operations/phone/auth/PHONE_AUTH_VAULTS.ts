/**
 * .what = the keyrack vaults a phone key may live on, each with what the human should know of it
 * .why = the human picks the vault; there is no default, since the right one depends on whether
 *        the key must reach every grove (aws.params) or stay on this one (os.secure)
 */
export const PHONE_AUTH_VAULTS = [
  { vault: 'os.secure', note: 'this grove only, encrypted at rest' },
  { vault: 'os.daemon', note: 'this grove only, in memory until it reboots' },
  { vault: '1password', note: 'your 1password vault, read on each send' },
  {
    vault: 'aws.params',
    note: 'every grove of the camp; the key name carries the workspace',
  },
] as const;

export type PhoneAuthVault = (typeof PHONE_AUTH_VAULTS)[number]['vault'];
