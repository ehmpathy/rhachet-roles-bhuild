/**
 * .what = where a repo keeps its roadmap: each route's appendix, one content file per version
 * .why = the set, the get, the pulse, and the render all start from the newest version; one finder,
 *        so no two of them can disagree on which that is
 */
const fs = require('fs');
const path = require('path');

/**
 * .what = the newest roadmap content of a repo, and every route that has any
 * .note = `newest` is null where no route has any. where several have some, a caller refuses by
 *         `routes`, since a version of one route says naught about another's
 */
const getNewestContent = ({ repoRoot }) => {
  const behaviorDir = path.join(repoRoot, '.behavior');
  const found = [];
  for (const route of fs.existsSync(behaviorDir)
    ? fs.readdirSync(behaviorDir)
    : []) {
    const appendix = path.join(behaviorDir, route, 'appendix');
    if (!fs.existsSync(appendix)) continue;
    for (const name of fs.readdirSync(appendix)) {
      const m = /^roadmap\.content\.v(\d+)\.json$/.exec(name);
      if (m)
        found.push({
          route,
          version: Number(m[1]),
          file: path.join(appendix, name),
        });
    }
  }
  const routes = [...new Set(found.reduce((acc, f) => [...acc, f.route], []))];
  const newest = found.sort((a, b) => b.version - a.version)[0] || null;
  return { newest, routes };
};

/** .what = the page a content version draws into, by default: beside it, by the same version */
const asPageOfContent = ({ content }) =>
  path.join(path.dirname(content.file), `roadmap.v${content.version}.html`);

module.exports = { getNewestContent, asPageOfContent };
