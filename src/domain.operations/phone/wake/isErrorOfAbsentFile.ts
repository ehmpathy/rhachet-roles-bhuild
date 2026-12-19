/**
 * .what = is this thrown value a node fs error for a file that does not exist
 * .why = a seat with no seen mark yet has seen no post; that absence is a value, not a fault
 *
 * .note = a node fs error may come from another realm, so its code is read by shape, not by class
 */
export const isErrorOfAbsentFile = (input: { error: unknown }): boolean =>
  typeof input.error === 'object' &&
  input.error !== null &&
  'code' in input.error &&
  input.error.code === 'ENOENT';
