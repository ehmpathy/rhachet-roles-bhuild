import { genPhoneRefusal } from '../render/genPhoneRefusal';

/**
 * .what = the refusal of a text that names no one
 */
export const genPhoneRefusalOfNoPeer = () =>
  genPhoneRefusal({
    vibe: 'bummer, that text has no one to go to',
    headline: 'a text must name a peer',
    nodes: [
      {
        text: 'pass one or more: --into <address>, or a group: --into group:<id>; see who: rhx phone.contacts get',
      },
    ],
  });
