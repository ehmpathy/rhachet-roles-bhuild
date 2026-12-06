/**
 * .what = escapes the three characters slack reads as control text: & < >
 * .why = slack reads <!channel>, <!here> and <@U...> as mentions that alert people, and & as an
 *        entity, so a pasted log line could alert a whole channel; the escaped text shows as the
 *        seat wrote it and alerts no one
 *
 * .note = & goes first, so the & of the other two escapes is never escaped again
 * .ref = slack docs on message text: escape &, < and > as &amp;, &lt; and &gt;
 */
export const asPhoneSlackTextEscaped = (input: { text: string }): string =>
  input.text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
