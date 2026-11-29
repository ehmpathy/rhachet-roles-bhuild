/**
 * .what = the hook one manifest header line names, or null if the line names none
 * .why  = a header reads `# <event> · <matcher> · <timeout> · <author> · <command>`; a command
 *         may itself hold ` · `, so every cell past the author is joined back into it
 * .note = a header line with no ` · ` cells (the manifest's own title line) holds no hook
 */
const asHookOfHeaderLine = (input: {
  line: string;
}): { event: string; matcher: string; author: string; command: string } | null => {
  const cells = input.line.slice(2).split(' · ');
  const event = cells[0];
  const matcher = cells[1];
  const author = cells[3];
  const command = cells.slice(4).join(' · ');
  if (!event || !matcher || !author || !command) return null;
  return { event, matcher, author, command };
};

/**
 * .what = the hooks a rhachet dispatch manifest binds, read from its `#` header lines
 * .why  = each entry opens with a header, the human-read form of the row below it. one parse,
 *         so every reader of a manifest (the cli hook check, the blackbox hook reader) agrees
 *         on its shape
 */
export const asHooksOfDispatchManifest = (input: {
  manifest: string;
}): { event: string; matcher: string; author: string; command: string }[] =>
  input.manifest
    .split('\n')
    .filter((line) => line.startsWith('# '))
    .flatMap((line) => asHookOfHeaderLine({ line }) ?? []);
