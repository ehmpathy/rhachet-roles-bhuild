/**
 * .what = clamps that each require or always rule has a forbid pair, that the
 *         two cite each other, and that each shepherd rule sits in the dir its
 *         catalog files it under
 *
 * .why  = a forbid names the shape of the mistake, so it bites before the act; a
 *         require alone is read after. a pair that cites one way strands the
 *         reader who lands on the other half. and a catalog says where to read a
 *         rule, so a rule filed elsewhere is a rule the catalog cannot reach
 */
import * as fs from 'fs';
import * as path from 'path';
import { given, then, when } from 'test-fns';

const DIRS_OF_RULES = ['shepherd/briefs', 'decomposer/briefs/entask'];

const SUBDOMAINS_OF_SHEPHERD = ['foresight', 'clearance', 'coherence'];

/**
 * .what = the rules under a dir, at any depth, each as a path from that dir
 * .why  = a rule sits in the subdir of what it guards
 */
const getAllRulesOfDir = (input: { dir: string }): string[] =>
  fs
    .readdirSync(input.dir, { encoding: 'utf-8', recursive: true })
    .filter((rel) => /^rule\..*\.md$/.test(path.basename(rel)))
    .filter((rel) => !rel.includes('.demo='))
    .sort();

/**
 * .what = the require and always rules of a dir that no forbid pairs with
 * .why  = a pair counts only where each half cites the other
 */
const getAllRulesUnpaired = (input: { dir: string }): string[] => {
  const rules = getAllRulesOfDir(input);
  const getText = (rel: string): string =>
    fs.readFileSync(path.join(input.dir, rel), 'utf-8');
  const asCite = (rel: string): string => `\`${path.basename(rel, '.md')}\``;
  const isForbid = (rel: string): boolean =>
    path.basename(rel).startsWith('rule.forbid.');
  const forbids = rules.filter(isForbid);
  const requires = rules.filter((rel) => !isForbid(rel));
  return requires.filter(
    (rel) =>
      !forbids.some(
        (forbid) =>
          getText(rel).includes(asCite(forbid)) &&
          getText(forbid).includes(asCite(rel)),
      ),
  );
};

/**
 * .what = the rules a catalog files, each as `<section>/<rule>.md`
 * .why  = a section of a catalog names the subdir its rules sit in
 */
const getAllRulesOfCatalog = (input: { text: string }): string[] =>
  input.text
    .split('\n## .')
    .slice(1)
    .flatMap((section) =>
      Array.from(
        section.matchAll(/^\| `(rule\.[^`]+)` \|/gm),
        (line) => `${section.split('\n')[0]}/${line[1]}.md`,
      ),
    )
    .sort();

describe('rulePairs', () => {
  given('[case1] the rules a role ships', () => {
    when('[t0] each require and always rule is read beside the forbids', () => {
      DIRS_OF_RULES.forEach((dirRel) => {
        const dir = path.join(__dirname, dirRel);

        then(`${dirRel}: has rules to read`, () => {
          expect(
            getAllRulesOfDir({ dir }).filter((rel) =>
              path.basename(rel).startsWith('rule.require.'),
            ).length,
          ).toBeGreaterThan(0);
        });

        then(`${dirRel}: each has a forbid pair, cited both ways`, () => {
          expect(getAllRulesUnpaired({ dir })).toEqual([]);
        });
      });
    });
  });

  given('[case2] the catalogs of the shepherd rules', () => {
    when('[t0] each catalog is read beside its dir', () => {
      SUBDOMAINS_OF_SHEPHERD.forEach((subdomain) => {
        const dir = path.join(__dirname, 'shepherd/briefs', subdomain);

        then(`${subdomain}: each rule sits in the dir of its section`, () => {
          const text = fs.readFileSync(
            path.join(dir, `catalog.of=${subdomain}-rule._.md`),
            'utf-8',
          );
          const rulesFiled = getAllRulesOfCatalog({ text });
          expect(rulesFiled.length).toBeGreaterThan(0);
          expect(rulesFiled).toEqual(getAllRulesOfDir({ dir }));
        });
      });
    });
  });
});
