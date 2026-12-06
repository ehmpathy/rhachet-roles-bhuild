/**
 * .what = masks each 8-hex text alias with an ordinal by first sight: <text1>, <text2>, ...
 * .why = an alias differs run to run, so it is masked; but one mask for all aliases would let a
 *        reply that names the wrong text match the snapshot. an ordinal per distinct alias keeps
 *        which text each line names, so a wrong `re` shows as a diff
 *
 * .note = the ordinals count within one body, so call it once per snapshot body
 * .note = never the hex after a url escape `%`, so a manifest color stays readable
 * .note = deliberate mutation: the ordinal record is local to one call, and grows by first sight
 */
export const asMaskedOfTextAliases = (input: { output: string }): string => {
  const ordinalOf: Record<string, number> = {};
  return input.output.replace(/(?<!%)\b[0-9a-f]{8}\b/g, (alias) => {
    ordinalOf[alias] ??= Object.keys(ordinalOf).length + 1;
    return `<text${ordinalOf[alias]}>`;
  });
};
