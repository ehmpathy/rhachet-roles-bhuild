/**
 * .what = where a repo keeps its roadmap: each route's appendix, one content file per version
 * .why = the set, the get, the pulse, and the render all start from the newest version; one finder,
 *        so no two of them can disagree on which that is
 * .note = a version is the day it was written, then its iteration, e.g. v2026.12.31.n002. its file, its
 *         page, and the version it declares all spell it the same, so one leads a reader to the others
 */
const fs = require('fs');
const path = require('path');

const VERSION_SHAPE = 'v(\\d{4}\\.(?:0[1-9]|1[0-2])\\.(?:0[1-9]|[12]\\d|3[01]))\\.n(\\d{3,})';

/**
 * .what = a day and an iteration, as a version
 * .why = the day says how fresh a page is, and the iteration orders two pages of one day. it runs on
 *        across days, so it alone says which version is the newest
 */
const asContentVersion = ({ day, iteration }) =>
  `v${day.split('-').join('.')}.n${String(iteration).padStart(3, '0')}`;

/** .what = the name of the file a version lives in */
const asContentName = ({ version }) => `roadmap.content.${version}.json`;

/** .what = the version a content file is named by, and its iteration; null where its name carries none */
const getVersionOfFile = ({ file }) => {
  const parts = new RegExp(`^roadmap\\.content\\.(${VERSION_SHAPE})\\.json$`).exec(path.basename(file));
  return parts ? { version: parts[1], iteration: Number(parts[3]) } : null;
};

/** .what = each versioned content file of one directory */
const getAllContentOfDir = ({ dir }) =>
  fs.readdirSync(dir).reduce((acc, name) => {
    const named = getVersionOfFile({ file: name });
    return named ? [...acc, { ...named, file: path.join(dir, name) }] : acc;
  }, []);

/** .what = the content file of one iteration, whatever its day; null where there is none */
const getContentOfIteration = ({ dir, iteration }) =>
  getAllContentOfDir({ dir }).find((content) => content.iteration === iteration) || null;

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
    for (const content of getAllContentOfDir({ dir: appendix })) found.push({ route, ...content });
  }
  const routes = [...new Set(found.reduce((acc, f) => [...acc, f.route], []))];
  const newest = found.sort((a, b) => b.iteration - a.iteration)[0] || null;
  return { newest, routes };
};

/** .what = the page a content version draws into, by default: beside it, by the same version */
const asPageOfContent = ({ content }) =>
  path.join(path.dirname(content.file), `roadmap.${content.version}.html`);

/** .what = the fault in the version a content file declares, with its fix; null where there is none */
const getContentVersionFault = ({ version, file }) => {
  const name = path.basename(file);
  const named = getVersionOfFile({ file });
  if (!new RegExp(`^${VERSION_SHAPE}$`).test(String(version)))
    return {
      msg: `content.meta.version ${version} is no v<year>.<month>.<day>.n<iteration>`,
      fix: `write the day this content was written, then its iteration, e.g. ${asContentVersion({ day: '2026-12-01', iteration: named ? named.iteration : 1 })}`,
    };
  // a file named for no version, e.g. a draft, has none to disagree with
  if (!/^roadmap\.content\..+\.json$/.test(name) || name === asContentName({ version })) return null;
  return {
    msg: `content.meta.version ${version} is not the version its file is named by, ${name}`,
    fix: named ? `set it to ${named.version}` : `rename the file to ${asContentName({ version })}`,
  };
};

module.exports = {
  asContentVersion,
  asContentName,
  getVersionOfFile,
  getContentOfIteration,
  getNewestContent,
  asPageOfContent,
  getContentVersionFault,
};
