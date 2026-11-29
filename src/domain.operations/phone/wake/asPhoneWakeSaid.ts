/**
 * .what = the one line a woken seat reads
 * .why = the daemon says it as a prompt, so the seat's onTalk hook prints the post above it; the
 *        line names the post and the next move, and asks for no reply
 * .note = the line names a read that works whatever the seat's hooks subscribe to: a role tag the
 *         seat's hooks do not read, or a post retired while the wake waited, still costs one read,
 *         never a guess
 */
export const asPhoneWakeSaid = (input: {
  post: { slug: string; author: string };
}): string =>
  `📢 a bulletin was posted for you: ${input.post.slug} (by ${input.post.author}). it shows above; if not, read it with \`rhx bulletin get\` (absent there = retired). then carry on.`;
