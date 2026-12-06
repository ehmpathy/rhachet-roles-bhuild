/**
 * .what = masks the clock and hash of each genTempDir name: <clock>.<slug>.<hash> → <when>.<slug>.<hash>
 * .why = a temp tree's name carries the clock of the run, so a snapshot that names one never
 *        matches twice and puts a timestamp in a tracked file
 *
 * .note = apply it LAST, after every path mask: the repo and tree masks key on the temp dir's own
 *         name, and a mask that rewrote that name first would leave the whole path raw
 */
export const asMaskedOfTempDirNames = (input: { output: string }): string =>
  input.output.replace(
    /\d{4}-\d{2}-\d{2}T\d{2}-\d{2}-\d{2}\.\d{3}Z\.([a-z0-9-]+)\.[0-9a-f]{8}/g,
    '<when>.$1.<hash>',
  );
