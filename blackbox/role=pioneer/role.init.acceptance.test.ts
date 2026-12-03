import { describePeerCheckAcceptance } from '../.test/describePeerCheckAcceptance';

/**
 * .what = proves the pioneer's consumer path end to end: init binds its peer
 *         check, the bound hook prints the navigator notice, and the printed
 *         link silences it
 */
describePeerCheckAcceptance({
  role: 'pioneer',
  peer: { repo: 'bhrain', role: 'navigator' },
});
