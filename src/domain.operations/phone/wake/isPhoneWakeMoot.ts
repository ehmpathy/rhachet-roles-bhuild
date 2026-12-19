/**
 * .what = has the seat already been shown the post a wake names
 * .why = a seat that prompted between the post and the wake read the post through its own hook,
 *        so a wake said now would cost it an empty turn
 *
 * .note = the seen mark has one `slug|said-at` key per line; an empty mark means the seat has
 *         seen naught
 */
export const isPhoneWakeMoot = (input: {
  seenMark: string;
  post: { slug: string; saidAt: string };
}): boolean =>
  input.seenMark
    .split('\n')
    .includes(`${input.post.slug}|${input.post.saidAt}`);
