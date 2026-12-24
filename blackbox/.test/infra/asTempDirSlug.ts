/**
 * .what = the slug genTempDir takes, from a dir prefix that may end in dashes
 * .why = a prefix like `test-git-repo-` reads as a name part; genTempDir joins its own
 *        dot parts after the slug, so a trail dash would sit before a dot
 */
export const asTempDirSlug = (input: { prefix: string }): string =>
  input.prefix.replace(/-+$/, '');
