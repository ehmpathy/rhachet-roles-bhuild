#!/usr/bin/env bash
######################################################################
# .what = get the newest roadmap page of a repo: its file, its url, and
#         the day its progress was posted; --open shows it in a browser
#
# .why  = a page no one can find is a page no one reads; the one who asks
#         "where does it stand?" gets the newest page in one call, or its
#         url to pipe into another tool
#
# usage:
#   rhx roadmap.render.get                          # the newest page and its url
#   rhx roadmap.render.get --open                   # and open it in your browser
#   rhx roadmap.render.get --output url | tail -1   # the url alone, to pipe
#   rhx roadmap.render.get --page <file.html>       # another page of this repo
#
# guarantee:
#   - reads only: it draws no page. to draw one: rhx roadmap.render.set
#   - the newest page is the one of the newest content version, so an older
#     page is never shown as the current one; if it is not drawn yet, exit 2
#     names the call that draws it
#   - --output url prints the url and no more; rhx prints its own frame above
#     any skill's output, so a pipe takes the last line
#   - opens a page only on --open; with no browser to reach, exit 2 names
#     the url to open by hand
######################################################################
set -euo pipefail

PAGE=""
OPEN="false"
OUTPUT="tree"

while [[ $# -gt 0 ]]; do
  case "$1" in
    --) shift ;;
    --skill|--role|--repo) shift 2 ;;
    --page|--output)
      if [[ $# -lt 2 ]]; then
        echo "✋ ConstraintError: $1 lacks its value" >&2
        echo "   └─ fix: rhx roadmap.render.get --help" >&2
        exit 2
      fi
      if [[ "$1" == "--page" ]]; then PAGE="$2"; else OUTPUT="$2"; fi
      shift 2 ;;
    --open) OPEN="true"; shift ;;
    --help|-h) awk 'NR > 2 && /^#####/ { exit } NR > 2 { sub(/^# ?/, ""); print }' "$0"; exit 0 ;;
    *) echo "✋ ConstraintError: unknown option: $1" >&2; echo "   └─ fix: rhx roadmap.render.get --help" >&2; exit 2 ;;
  esac
done

if [[ "$OUTPUT" != "tree" && "$OUTPUT" != "url" ]]; then
  echo "✋ ConstraintError: --output must be tree or url, got: $OUTPUT" >&2
  echo "   └─ fix: rhx roadmap.render.get --output url" >&2
  exit 2
fi

SKILL_DIR="$(cd "$(dirname "$0")" && pwd)"
REPO_ROOT="$(git rev-parse --show-toplevel)"

node - "$SKILL_DIR" "$REPO_ROOT" "$PAGE" "$OPEN" "$OUTPUT" <<'NODE'
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const { pathToFileURL } = require('url');
const [skillDir, repoRootGiven, pageArg, open, output] = process.argv.slice(2);
// each path follows its symlinks, so a page reached through one never reads as outside the repo
const repoRoot = fs.realpathSync(repoRootGiven);
const { getNewestContent, asPageOfContent } = require(path.join(skillDir, '../roadmap.content.js'));
const fail = (msg, fix) => {
  process.stderr.write(`✋ ConstraintError: ${msg}\n   └─ fix: ${fix}\n`);
  process.exit(2);
};
const asMalfunction = (msg) => {
  process.stderr.write(`💥 MalfunctionError: ${msg}\n`);
  process.exit(1);
};
// a throw not named here reaches a human with a class, never as a raw stack
process.on('uncaughtException', (e) => asMalfunction(String((e && e.message) || e).split('\n')[0]));

// a page the caller names: an html file of this repo
const getPageNamed = () => {
  if (!/\.html$/.test(pageArg)) fail(`--page is not an html file: ${pageArg}`, 'rhx roadmap.render.get --page <file.html>');
  if (!fs.existsSync(pageArg)) fail(`page not found: ${pageArg}`, 'name an extant page, or drop --page for the newest one');
  const page = fs.realpathSync(pageArg);
  if (!page.startsWith(`${repoRoot}${path.sep}`)) fail(`path must be within the repo: ${pageArg}`, 'run this in the repo that keeps the page');
  return { page, lines: [] };
};

// the page of the newest content version of the one route that has any
const getPageNewest = () => {
  const { newest, routes } = getNewestContent({ repoRoot });
  if (routes.length === 0) fail('no roadmap.content.<version>.json found in any route appendix', 'write the first one; its shape is in howto.render-a-roadmap (role shepherd)');
  if (routes.length > 1) fail(`roadmap content found in ${routes.length} routes: ${routes.join(', ')}`, 'name the page: rhx roadmap.render.get --page <file.html>');
  const contentAt = path.relative(repoRoot, newest.file);
  const page = asPageOfContent({ content: newest });
  if (!fs.existsSync(page)) fail(`the newest roadmap, ${newest.version}, is not drawn yet`, `rhx roadmap.render.set --content ${contentAt} --into ${path.relative(repoRoot, page)}`);
  // the read and the parse are apart, so a read fault is never named as bad json
  const text = fs.readFileSync(newest.file, 'utf8');
  let content;
  try { content = JSON.parse(text); } catch (e) { fail(`content is not json: ${e.message}`, `repair ${contentAt}`); }
  const asOf = ((content || {}).meta || {}).asOf || 'never, so it shows the roadmap alone';
  return { page, lines: [`   ├─ content: ${contentAt}`, `   ├─ progress posted: ${asOf}`] };
};

const { page, lines } = pageArg ? getPageNamed() : getPageNewest();
const url = pathToFileURL(page).href;

// open it, where the caller asked and a browser can be reached
if (open === 'true') {
  const opener = process.platform === 'darwin' ? 'open' : 'xdg-open';
  const byHand = `open it by hand: ${url}`;
  if (opener === 'xdg-open' && !process.env.DISPLAY && !process.env.WAYLAND_DISPLAY) fail('this seat has no screen, so no browser can open', byHand);
  const run = spawnSync(opener, [url], { stdio: 'ignore' });
  if (run.error && run.error.code === 'ENOENT') fail(`${opener} is not installed, so no browser can open`, byHand);
  if (run.error || run.status !== 0) asMalfunction(`${opener} could not open the page: ${(run.error && run.error.message) || `it exited ${run.status}`}\n   └─ ${byHand}`);
}

if (output === 'url') {
  process.stdout.write(`${url}\n`);
  process.exit(0);
}
process.stdout.write([
  '🦫 dam fine',
  '',
  '🏮 roadmap.render.get',
  ...lines,
  `   ├─ page: ${path.relative(repoRoot, page)}`,
  `   ├─ url: ${url}`,
  open === 'true' ? '   └─ opened in your browser' : '   └─ to open it in your browser: add --open',
  '',
].join('\n'));
NODE
