import { types } from 'util';

/**
 * .what = is this thrown value an error, from this realm or node's own
 * .why = an fs fault is a native error from node's own realm, which `instanceof Error` can miss
 *        (a jest vm is one such realm); a catch that rethrows non-errors must not rethrow these
 */
export const isErrorOfAnyRealm = (value: unknown): value is Error =>
  value instanceof Error || types.isNativeError(value);
