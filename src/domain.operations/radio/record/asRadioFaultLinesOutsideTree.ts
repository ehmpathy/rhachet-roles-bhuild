const TREE_GLYPH_LEAD = /^[├└│]/;

/**
 * .what = the lines of a fault's text, trimmed and non-blank, with our own treestruct blocks cut:
 *         each tree glyph line, and the label line right above a tree
 * .why = our own errors nest what they checked under a bare label (`checked`, then `├─ …`). a
 *        label like `checked` matches no shape of our own text, so a pick of words would land on
 *        it and show it as if upstream said it. github's error text never draws a tree
 */
export const asRadioFaultLinesOutsideTree = (input: {
  text: string | null;
}): string[] => {
  const lines = (input.text ?? '')
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line.length > 0);
  return lines.filter(
    (line, index) =>
      !TREE_GLYPH_LEAD.test(line) &&
      !TREE_GLYPH_LEAD.test(lines[index + 1] ?? ''),
  );
};
