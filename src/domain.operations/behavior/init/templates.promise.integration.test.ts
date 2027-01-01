import { existsSync, readFileSync } from 'fs';
import { MalfunctionError } from 'helpful-errors';
import path from 'path';
import { given, then, useBeforeAll, when } from 'test-fns';

/**
 * .what = the clamp on the promise + requirement-collapse lanes in the guard templates
 * .why  = a lane's rules glob that names a file no one ships is dropped without error, so a typo
 *         in a lane here would silence its review and ship green. each assertion pins one lane, or
 *         one glob, to the rule it must read.
 *
 * .note = reads the source templates directly (init copies them verbatim, save for $BEHAVIOR_DIR_REL)
 */
const TEMPLATES_DIR = path.join(__dirname, 'templates');
const REPO_ROOT = path.join(__dirname, '..', '..', '..', '..');
const RULES_DIR = path.join(
  REPO_ROOT,
  'src/domain.roles/behaver/briefs/practices/behavior.vision',
);

const RULE_COLLAPSE_PATH =
  "'.agent/repo=bhuild/role=behaver/briefs/practices/behavior.vision/rule.require.requirement-collapse.md'";
const RULE_EXPANSION_PATH =
  "'.agent/repo=bhuild/role=behaver/briefs/practices/behavior.vision/rule.forbid.requirement-expansion.md'";
const RULE_ARCHITECT_GLOB =
  "'.agent/repo=ehmpathy/role=architect/briefs/practices/**/rule.{require.complexity-collapse,forbid.complexity-expansion}.md'";

/**
 * .what = reads one template that must be present
 * .why  = an absent file throws inside the `then` that reads it, never a vacuous pass
 */
const getOneTemplateContentRequired = (input: { name: string }): string => {
  const templatePath = path.join(TEMPLATES_DIR, input.name);
  if (!existsSync(templatePath))
    throw new MalfunctionError('template absent', {
      name: input.name,
      templatePath,
    });
  return readFileSync(templatePath, 'utf-8');
};

/**
 * .what = the `run:` line of the lane with a given slug
 * .why  = a pin on one lane must not pass by a match in a neighbor lane
 */
const getOneLaneRunRequired = (input: {
  text: string;
  slug: string;
}): string => {
  const lines = input.text.split('\n');
  const at = lines.findIndex((line) => line.includes(`- slug: ${input.slug}`));
  if (at < 0) throw new MalfunctionError('lane absent', { slug: input.slug });
  const run = lines.slice(at + 1, at + 4).find((line) => line.includes('run:'));
  if (!run) throw new MalfunctionError('lane has no run', { slug: input.slug });
  return run;
};

describe('templates.promise', () => {
  given('[case1] the vision guards', () => {
    const VARIANTS = ['1.vision.guard.light', '1.vision.guard.heavy'] as const;
    VARIANTS.forEach((name) => {
      when(`[t0] ${name} is read`, () => {
        const scene = useBeforeAll(async () => ({
          text: getOneTemplateContentRequired({ name }),
        }));

        then('its requirement-collapse lane reads the collapse rule', () => {
          const run = getOneLaneRunRequired({
            text: scene.text,
            slug: 'requirement-collapse',
          });
          expect(run).toContain(`--rules ${RULE_COLLAPSE_PATH}`);
          expect(run).toContain("--refs '$route/0.wish.md'");
          expect(run).toContain("--paths-with '$route/1.vision.*.md'");
        });
      });
    });
  });

  given('[case2] the criteria guard', () => {
    when('[t0] 2.1.criteria.blackbox.guard.heavy is read', () => {
      const scene = useBeforeAll(async () => ({
        text: getOneTemplateContentRequired({
          name: '2.1.criteria.blackbox.guard.heavy',
        }),
      }));

      then('its requirement-expansion lane reads the expansion rule', () => {
        const run = getOneLaneRunRequired({
          text: scene.text,
          slug: 'requirement-expansion',
        });
        expect(run).toContain(`--rules ${RULE_EXPANSION_PATH}`);
        expect(run).toContain("--refs '$route/1.vision.yield.md'");
      });

      then('its peer lane is gated by the reviewed? judge', () => {
        expect(scene.text).toContain('judges:');
        expect(scene.text).toContain('--mechanism reviewed?');
      });
    });
  });

  given('[case3] the blueprint guards', () => {
    const VARIANTS = [
      '3.3.1.blueprint.product.guard.light',
      '3.3.1.blueprint.product.guard.heavy',
    ] as const;
    VARIANTS.forEach((name) => {
      when(`[t0] ${name} is read`, () => {
        const scene = useBeforeAll(async () => ({
          text: getOneTemplateContentRequired({ name }),
        }));

        then('its requirement-expansion lane reads the expansion rule', () => {
          const run = getOneLaneRunRequired({
            text: scene.text,
            slug: 'requirement-expansion',
          });
          expect(run).toContain(`--rules ${RULE_EXPANSION_PATH}`);
          expect(run).toContain("--paths-with '$route/2.*.md'");
        });

        then('its arch-hazards-maintenance lane reads the architect globs', () => {
          const run = getOneLaneRunRequired({
            text: scene.text,
            slug: 'arch-hazards-maintenance',
          });
          expect(run).toContain(`--rules ${RULE_ARCHITECT_GLOB}`);
        });
      });
    });
  });

  given('[case4] the execution guards', () => {
    const VARIANTS = [
      '5.1.execution.from_vision.guard',
      '5.1.execution.phase0_to_phaseN.guard',
    ] as const;
    VARIANTS.forEach((name) => {
      when(`[t0] ${name} is read`, () => {
        const scene = useBeforeAll(async () => ({
          text: getOneTemplateContentRequired({ name }),
        }));

        then('its behavior-intent-coverage lane reads the expansion rule', () => {
          const run = getOneLaneRunRequired({
            text: scene.text,
            slug: 'behavior-intent-coverage',
          });
          expect(run).toContain(`--rules ${RULE_EXPANSION_PATH}`);
        });

        then('its arch-hazards-maintenance lane reads the architect globs', () => {
          const run = getOneLaneRunRequired({
            text: scene.text,
            slug: 'arch-hazards-maintenance',
          });
          expect(run).toContain(`--rules ${RULE_ARCHITECT_GLOB}`);
        });
      });
    });
  });

  given('[case5] the behaver rules the lanes name', () => {
    const FILES = [
      'rule.require.requirement-collapse.md',
      'rule.require.requirement-collapse.md.min',
      'rule.forbid.requirement-expansion.md',
      'rule.forbid.requirement-expansion.md.min',
    ] as const;
    FILES.forEach((file) => {
      when(`[t0] ${file} is sought`, () => {
        then('it ships in the behaver role', () => {
          expect(existsSync(path.join(RULES_DIR, file))).toBe(true);
        });
      });
    });
  });
});
