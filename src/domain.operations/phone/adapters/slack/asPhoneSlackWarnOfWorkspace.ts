/**
 * .what = the warn for a token whose workspace is not the workspace its reach names, else null
 * .why = auth.test names the workspace of the token, not of the reach; a token pasted into the wrong
 *        reach proves fine, and each send would then reach a workspace the human did not mean
 *
 * .note = the reach matches when its name is the team name or the subdomain of the workspace url,
 *         each compared in lower case
 */
export const asPhoneSlackWarnOfWorkspace = (input: {
  workspace: string;
  team: string;
  url: string;
}): string | null => {
  const named = input.workspace.toLowerCase();
  const subdomain = input.url.match(/^https?:\/\/([^./]+)\./i)?.[1] ?? '';
  const isSame =
    input.team.toLowerCase() === named || subdomain.toLowerCase() === named;
  if (isSame) return null;
  const of = subdomain || input.team;
  return `🟡 this reach names ${input.workspace}, but the token is of workspace ${of}; if that is wrong, install the app into ${input.workspace} and run this again`;
};
