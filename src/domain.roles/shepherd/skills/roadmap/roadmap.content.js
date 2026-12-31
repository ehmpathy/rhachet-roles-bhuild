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

/**
 * .what = the version a content file declares: the day it was written, then its iteration
 * .why = the day says how fresh a page is, and the iteration orders two pages of one day. the iteration is
 *        the N of its file, roadmap.content.vN.json, so a version leads a reader straight to its file
 */
const asContentVersion = ({ day, iteration }) =>
  `v${day.split('-').join('.')}.n${String(iteration).padStart(3, '0')}`;

/** .what = the fault in the version a content file declares, with its fix; null where there is none */
const getContentVersionFault = ({ version, file }) => {
  const name = path.basename(file);
  const iterationOfFile = /\.v(\d+)\.json$/.exec(name)?.[1] ?? null;
  const parts = /^v(\d{4}\.(?:0[1-9]|1[0-2])\.(?:0[1-9]|[12]\d|3[01]))\.n(\d{3,})$/.exec(String(version));
  if (!parts)
    return {
      msg: `content.meta.version ${version} is no v<year>.<month>.<day>.n<iteration>`,
      fix: `write the day this content was written, then its iteration, e.g. ${asContentVersion({ day: '2026-12-01', iteration: iterationOfFile ?? 1 })}`,
    };
  // a file with no iteration in its name has none to disagree with
  if (iterationOfFile === null || Number(parts[2]) === Number(iterationOfFile)) return null;
  return {
    msg: `content.meta.version ${version} names iteration ${Number(parts[2])}, but its file is ${name}`,
    fix: `set it to ${asContentVersion({ day: parts[1], iteration: iterationOfFile })}`,
  };
};

module.exports = { getNewestContent, asPageOfContent, asContentVersion, getContentVersionFault };
