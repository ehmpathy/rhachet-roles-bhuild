const SUFFIX = '.json';

/**
 * .what = the grove a registry file names, `<grove>.json`; null for a file that is not a record
 */
export const asGroveNameFromFile = (input: { file: string }): string | null =>
  input.file.endsWith(SUFFIX)
    ? input.file.slice(0, input.file.length - SUFFIX.length)
    : null;
