/**
 * .what = the human's words, from slack's escaped and marked-up form of them
 * .why = slack sends `&`, `<`, and `>` as `&amp;`, `&lt;`, and `&gt;`, and wraps a pasted link or a
 *        mention in `<…>` markup; the seat reads the words as the human saw them. the inverse of
 *        asPhoneSlackTextEscaped for the entities
 *
 * .note = markup goes first: a literal `<` or `>` the human typed arrives as an entity, so every raw
 *         `<…>` is slack's own markup. `&amp;` goes last, so `&amp;lt;` reads `&lt;` (the human typed
 *         that), not `<`
 */
export const asPhoneSlackTextUnescaped = (input: { text: string }): string =>
  input.text
    .replace(/<([^<>]*)>/g, (_whole, inner: string) =>
      asPhoneSlackMarkupSeen({ inner }),
    )
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&');

/**
 * .what = what the human saw for one `<…>` markup span
 * .why = a link shows its label (and the seat still needs the url), a mention shows a name
 */
const asPhoneSlackMarkupSeen = (input: { inner: string }): string => {
  // the first `|` parts the target from its label; a label may itself carry a `|`
  const bar = input.inner.indexOf('|');
  const target = bar < 0 ? input.inner : input.inner.slice(0, bar);
  const label = bar < 0 ? null : input.inner.slice(bar + 1);

  // a mention of a member, a channel, or a group: `@name`, `#name`
  if (target.startsWith('@')) return label ? `@${label}` : target;
  if (target.startsWith('#')) return label ? `#${label}` : target;
  if (target.startsWith('!subteam^')) return label ?? target.slice(1);
  if (target.startsWith('!')) return `@${target.slice(1)}`;

  // a mailto shows its address alone
  if (target.startsWith('mailto:')) return label ?? target.slice(7);

  // a link: the bare url, or the label with the url beside it so the seat can follow it
  const isLabelTheUrl =
    !label ||
    label === target ||
    `http://${label}` === target ||
    `https://${label}` === target;
  if (isLabelTheUrl) return target;
  return `${label} (${target})`;
};
