/**
 * .what = one node of a treestruct the phone prints: a branch with text, or a `│` spacer
 * .note = `children` is absent on a leaf, the common case by far; a required `children: []` on
 *         every leaf literal would add noise to each render with no sense gained
 */
export type PhoneTreeNode =
  | { text: string; children?: PhoneTreeNode[] }
  | { kind: 'spacer' };

/**
 * .what = a `│` line that sets one section of peers apart from the next, in place of a branch
 * .note = the spacer is known by its `kind`, never by its reference, so a copy of it renders the same
 */
export const PHONE_TREE_SPACER: PhoneTreeNode = { kind: 'spacer' };

/**
 * .what = renders treestruct nodes as `├─` / `└─` branch lines under a root
 * .why = every phone output and refusal shares the radio's tree shape; one renderer keeps the
 *        branch glyphs and the `│` continuation consistent across them
 */
export const asPhoneTreeLines = (input: { nodes: PhoneTreeNode[] }): string[] =>
  asPhoneTreeLinesAtIndent({ nodes: input.nodes, indent: '   ' });

/**
 * .what = renders nodes at one indent, and their children one level deeper
 * .why = depth in a treestruct is ownership; each child steps right under its parent's branch
 */
const asPhoneTreeLinesAtIndent = (input: {
  nodes: PhoneTreeNode[];
  indent: string;
}): string[] =>
  input.nodes.flatMap((node, index) => {
    if ('kind' in node) return [`${input.indent}│`];
    const isLast = index === input.nodes.length - 1;
    const head = `${input.indent}${isLast ? '└─' : '├─'} ${node.text}`;
    const children = asPhoneTreeLinesAtIndent({
      nodes: node.children ?? [],
      indent: `${input.indent}${isLast ? '   ' : '│  '}`,
    });
    return [head, ...children];
  });
