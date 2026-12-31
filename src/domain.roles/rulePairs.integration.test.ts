/**
 * .what = clamps that each require or always rule has a forbid pair, and that
 *         the two cite each other
 *
 * .why  = a forbid names the shape of the mistake, so it bites before the act; a
 *         require alone is read after. a pair that cites one way strands the
 *         reader who lands on the other half
 *
 * .note = the decomposer's `decompose/` and `review/` briefs serve its two
 *         deprecated skills, so they are out of scope
 */
import * as fs from 'fs';
import * as path from 'path';
import { given, then, when } from 'test-fns';

const DIRS_OF_RULES = ['shepherd/briefs', 'decomposer/briefs/entask'];

/**
 * .what = the require and always rules of a dir that no forbid pairs with
 * .why  = a pair counts only where each half cites the other
 */
const getAllRulesUnpaired = (input: { dir: string }): string[] => {
  const names = fs
    .readdirSync(input.dir)
    .filter((name) => /^rule\..*\.md$/.test(name) && !name.includes('.demo='));
  const getText = (name: string): string =>
    fs.readFileSync(path.join(input.dir, name), 'utf-8');
  const asCite = (name: string): string => `\`${name.replace(/\.md$/, '')}\``;
  const forbids = names.filter((name) => name.startsWith('rule.forbid.'));
  const requires = names.filter((name) => !name.startsWith('rule.forbid.'));
  return requires.filter(
    (name) =>
      !forbids.some(
        (forbid) =>
          getText(name).includes(asCite(forbid)) &&
          getText(forbid).includes(asCite(name)),
      ),
  );
};

describe('rulePairs', () => {
  given('[case1] the rules a role ships', () => {
    when('[t0] each require and always rule is read beside the forbids', () => {
      DIRS_OF_RULES.forEach((dirRel) => {
        const dir = path.join(__dirname, dirRel);

        then(`${dirRel}: has rules to read`, () => {
          expect(
            fs.readdirSync(dir).filter((name) => /^rule\.require\./.test(name))
              .length,
          ).toBeGreaterThan(0);
        });

        then(`${dirRel}: each has a forbid pair, cited both ways`, () => {
          expect(getAllRulesUnpaired({ dir })).toEqual([]);
        });
      });
    });
  });
});
