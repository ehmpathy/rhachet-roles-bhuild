import { genPhoneRefusal } from '../render/genPhoneRefusal';
import { asPhoneTextSecretKind } from './asPhoneTextSecretKind';

/**
 * .what = throws the refusal of a text that carries what looks like a credential
 * .why = a credential never leaves the grove; the one gate is shared by the send and by the
 *        registry's egress guard, so no path to an outside app skips it
 */
export const assertPhoneTextHasNoSecret = (input: { what: string }): void => {
  const secretKind = asPhoneTextSecretKind({ what: input.what });
  if (!secretKind) return;
  throw genPhoneRefusal({
    vibe: 'bummer, that text carries a secret',
    headline: `the text has what looks like ${secretKind}; it was not sent`,
    nodes: [{ text: 'cut the secret, and send the gist' }],
  });
};
