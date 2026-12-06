/**
 * .what = whether a keyrack read found its key, narrowed so the found value reads with no check
 * .why = a send keeps only the keys the keyrack had; an absent key adds no credential
 * .note = a type guard is passed whole to `.filter`, so it takes the read itself as its one input
 */
export const isPhoneKeyFound = <TRead extends { found: unknown }>(
  read: TRead,
): read is TRead & { found: NonNullable<TRead['found']> } =>
  read.found !== null && read.found !== undefined;
