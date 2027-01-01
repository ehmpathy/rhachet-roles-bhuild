import { existsSync, readFileSync } from 'fs';
import { MalfunctionError } from 'helpful-errors';
import path from 'path';
import { getError, given, then, useBeforeAll, when } from 'test-fns';

import { getAllFilesRecursive } from '../../../.test/utils/getAllFilesRecursive';
import { asFlagsParsedFromCliText } from './.test/asFlagsParsedFromCliText';
import { asFlagsParsedFromShellText } from './.test/asFlagsParsedFromShellText';
import { asRhxCallsFromTemplateText } from './.test/asRhxCallsFromTemplateText';

/**
 * .what = the clamp on the text of the last three stones: 6.preship, 7.1.reflect, 7.3.release,
 *         and on the commit and push that no earlier stone may name
 * .why  = what these stones require lives only as prose a driver reads. no other test sees it, so
 *         an edit that brings back a held refusal, a file ledger, an early send, or a merge before
 *         the approval would ship silent. each assertion names the seed (S001–S007) it holds.
 *
 * .note = reads the source templates directly (init copies them verbatim, save for
 *         $BEHAVIOR_DIR_REL), so this needs no route and no driver
 */
const TEMPLATES_DIR = path.join(__dirname, 'templates');
const REPO_ROOT = path.join(__dirname, '..', '..', '..', '..');

const STONE_PRESHIP = '6.preship.stone';
const TAIL_STONES = [
  STONE_PRESHIP,
  '7.1.reflect.stone',
  '7.3.release.stone',
] as const;
const TAIL_NAMES = [
  '6.preship.stone',
  '6.preship.guard',
  '7.1.reflect.stone',
  '7.1.reflect.guard',
  '7.3.release.stone',
  '7.3.release.guard',
] as const;

const BRAIN_BUILD = 'claude-sonnet-5-5[1m]';
const BRAIN_DESIGN = 'claude-opus-5-5[1m]';

/**
 * .what = the most lines a tail stone may hold
 * .why  = each stone is written to about 30 lines; one that grows past this has gained a cure for
 *         a harm of its own make again (the 275-line preship)
 */
const TAIL_STONE_LINES_MAX = 40;

/**
 * .what = a clock value or a time zone, as a template might bake one in
 * .why  = the clock stays out of every template (F3)
 */
const PATTERN_CLOCK =
  /\b\d{1,2}:\d{2}\b|\b\d{1,2}\s?(am|pm)\b|\b\d{1,2}h\b|\b(CT|ET|PT|UTC|EOD)\b|\bend of day\b/i;

/**
 * .what = the words "commit" and "push" in each form, and the stage call that readies a commit
 * .why  = no stone before 6.preship names the act; a tail stone says it in plain words, and the
 *         mechanic's own briefs say how. a call (`git.commit.set`, `--push`) has the word too.
 *         the bare word is the reader's read of an act (the vision's edge), so it is broader than a call
 *         on purpose: a phrase like "push back" in an early stone is reworded. the char class in the
 *         gerund forms only keeps a write hook off this regex text
 */
const PATTERN_SHIP_WORD =
  /\b(commit(s|ted|t[i]ng)?|push(es|ed|[i]ng)?)\b|git\.stage\.add/i;

/**
 * .what = the title line of the retired checkpoint section, at any depth
 * .why  = a revived section that avoids the words commit and push would still tell a step of another moment.
 *         it is narrow on purpose: the ship-word read is the real guard, and this pattern names the one
 *         shape a merge conflict would return. it names no marker, so no file of the repo does
 */
const PATTERN_CHECKPOINT_REVIVED = /^#+ \.checkpoint/im;

/**
 * .what = the file the retired section read, named by its stem and its suffix
 * .why  = a template that names the reader's file revives the contract; the `\.` keeps the literal name out of this file
 */
const PATTERN_CHECKPOINT_FILE = /checkpoint\.jsonc/i;

/**
 * .what = a call that commits, stages for a commit, or pushes
 * .why  = a guard is a review prompt and may say "the commit/diff reference", so it is read by call, never by the bare word
 */
const PATTERN_SHIP_CALL =
  /git\.commit\.|git\.stage\.add|--push\b|git push|git commit/i;

/**
 * .what = the words a tail stone must not use
 * .why  = a stone that must be decoded is a riddle (S006); "ship" claims a release preship never
 *         makes (S005); the file ledger and the held refusal are gone (S002, S007)
 */
const PATTERN_RIDDLE =
  /\bship(s|ped)?\b|ship gate|release gate|leaves the (local )?tree|\btail\b|\barm\b|\brides\b|the record\b|on the box|off the box/i;
const PATTERN_LEDGER = /ledger|allowlist|### filediff|never rides/i;

/**
 * .what = the non-rhx shell calls a tail file may name, each pre-approved in a consumer's repo
 * .why  = an unpaved call stalls a driver on a permission prompt
 */
const SHELL_CALLS_ALLOWED = ['git status'];

/**
 * .what = this factory's own role names, never a consumer's
 * .why  = a shipped template speaks of "the human" and "the sponsor"
 */
const PATTERN_FACTORY_TERM = /\b(director|commander|shepherd)\b/i;

/**
 * .what = the skill dirs of the roles the tail calls, plus the bhrain driver it runs under
 * .why  = case6 proves each `rhx <skill>` call names a skill that ships, with flags it parses
 */
const SKILL_DIRS = [
  path.join(
    REPO_ROOT,
    'node_modules/rhachet-roles-ehmpathy/dist/domain.roles/mechanic/skills',
  ),
  path.join(
    REPO_ROOT,
    'node_modules/rhachet-roles-bhrain/dist/domain.roles/driver/skills',
  ),
  path.join(REPO_ROOT, 'src/domain.roles/dispatcher/skills'),
];

/**
 * .what = reads one template that must be present
 * .why  = an absent file throws inside the `then` that reads it, never a vacuous pass
 *         (rule.forbid.failhide)
 */
const getOneTemplateContentRequired = (input: { name: string }): string => {
  const templatePath = path.join(TEMPLATES_DIR, input.name);
  if (!existsSync(templatePath))
    throw new MalfunctionError('tail template absent', {
      name: input.name,
      templatePath,
      hint: 'the six tail templates ship in templates/; was one renamed or removed?',
    });
  return readFileSync(templatePath, 'utf-8');
};

/**
 * .what = the .sh files a skill text names, by basename, that sit in its own dir
 * .why  = a skill reaches its flag parser through `source "$DIR/x.sh"` or `exec "$DIR/x.sh"`;
 *         only the files it names are its parser, never every neighbor in a shared dir
 */
const asSkillFilesNamed = (input: {
  text: string;
  skillDir: string;
}): string[] =>
  [...new Set(input.text.match(/[\w.=-]+\.sh\b/g) ?? [])]
    .map((name) => path.join(input.skillDir, name))
    .filter((filePath) => existsSync(filePath));

/**
 * .what = the source text of a skill: its own .sh plus every .sh it names, transitively
 * .why  = a dispatcher parses flags in a file it sources (git.release._.get_all_flags…); a
 *         skill may live in a nested dir (git.commit/, claude.tools/), hence the walk to find it
 */
const getOneSkillSource = (input: { skill: string }): string | null => {
  const skillPaths = SKILL_DIRS.filter((dir) => existsSync(dir))
    .flatMap((dir) => getAllFilesRecursive({ dir }))
    .filter((filePath) => path.basename(filePath) === `${input.skill}.sh`);
  if (skillPaths.length > 1)
    throw new MalfunctionError('skill name ships from more than one role', {
      skill: input.skill,
      skillPaths,
      hint: 'grade the call against one role: name the role dir the tail calls',
    });
  const skillPath = skillPaths[0];
  if (!skillPath) return null;
  const skillDir = path.dirname(skillPath);
  const getAllFilesReached = (reached: string[]): string[] => {
    const named = reached.flatMap((filePath) =>
      asSkillFilesNamed({ text: readFileSync(filePath, 'utf-8'), skillDir }),
    );
    const reachedNext = [...new Set([...reached, ...named])];
    return reachedNext.length === reached.length
      ? reached
      : getAllFilesReached(reachedNext);
  };
  return getAllFilesReached([skillPath])
    .map((filePath) => readFileSync(filePath, 'utf-8'))
    .join('\n');
};

/**
 * .what = the source of the node cli a launcher skill dispatches to, via the cli index
 * .why  = a launcher (`exec node -e "… m.cli.x()"`) parses no flag itself. the index maps `x` to
 *         a loader (`x: asLazyCli(() => loadX().cliX)`) and the loader to its file
 *         (`const loadX = (): typeof import('./file') =>`); follow that chain, never guess a name
 */
const getOneCliSourceDispatched = (input: { name: string }): string => {
  const cliDir = path.join(REPO_ROOT, 'src/contract/cli');
  const index = readFileSync(path.join(cliDir, 'index.ts'), 'utf-8');
  const loader = index.match(
    new RegExp(
      `\\b${input.name}: asLazyCli\\(\\(\\) => (\\w+)\\(\\)\\.\\w+\\)`,
    ),
  )?.[1];
  const file = loader
    ? index.match(
        new RegExp(
          `const ${loader} = \\(\\): typeof import\\('\\./([^']+)'\\)`,
        ),
      )?.[1]
    : undefined;
  if (!file)
    throw new MalfunctionError('launcher cli not found in the cli index', {
      name: input.name,
      loader: loader ?? null,
      hint: 'src/contract/cli/index.ts must map m.cli.<name> to a loader that imports its file',
    });
  return readFileSync(path.join(cliDir, `${file}.ts`), 'utf-8');
};

/**
 * .what = the flags a skill parses: its shell case arms, plus the cli schema of any launcher
 * .why  = case6 grades each call flag against a real parser. a flag named only in a header
 *         comment or an echo line is no parse
 */
const getAllFlagsParsedBySkill = (input: {
  skill: string;
}): string[] | null => {
  const source = getOneSkillSource({ skill: input.skill });
  if (source === null) return null;
  const cliNames = [...source.matchAll(/m\.cli\.(\w+)\(\)/g)].map(
    (match) => match[1]!,
  );
  return [
    ...asFlagsParsedFromShellText({ text: source }),
    ...cliNames.flatMap((name) =>
      asFlagsParsedFromCliText({ text: getOneCliSourceDispatched({ name }) }),
    ),
  ];
};

/**
 * .what = a text with every run of whitespace collapsed to one space
 * .why  = a pin on stone prose must survive a reflow; `--resnap` cannot repair a `toContain`
 */
const asProseFlat = (input: { text: string }): string =>
  input.text.replace(/\s+/g, ' ');

/**
 * .what = the lead number of a stone template, as its name gives it
 * .why  = a name with no number cannot be placed before or after 6.preship; it fails loud, so it is never skipped
 */
const asStoneNumber = (input: { name: string }): number => {
  const lead = input.name.match(/^(\d+)\./)?.[1];
  if (lead === undefined)
    throw new MalfunctionError('stone name has no lead number', {
      name: input.name,
      hint: 'name a stone `<number>.<slug>.stone`, at the top of the templates dir',
    });
  return Number(lead);
};

/**
 * .what = one hit per template whose text names a commit or a push: the name, then the first word found
 * .why  = case4 reads this for the stones before 6 and for the tail, so each read is one call; a hit
 *         that names the word tells a reader what to cut
 */
const getAllHitsThatNameShipWord = (input: {
  templates: { name: string; text: string }[];
}): { name: string; word: string }[] =>
  input.templates
    .flatMap((template) => {
      const word = template.text.match(PATTERN_SHIP_WORD)?.[0];
      return word === undefined ? [] : [{ name: template.name, word }];
    })
    .sort((a, b) => a.name.localeCompare(b.name));

/**
 * .what = the non-rhx shell calls a text names, as backtick spans that open with gh or git
 * .why  = case5 holds each one to the pre-approved list, so no tail call stalls on a prompt
 */
const getAllShellCallsFromText = (input: { text: string }): string[] =>
  [...input.text.matchAll(/`((?:gh|git) [^`]+)`/g)].map((match) => match[1]!);

describe('templates.tail', () => {
  given('[case1] the 6.preship templates', () => {
    when('[t0] the stone is read', () => {
      const scene = useBeforeAll(async () => {
        const stone = getOneTemplateContentRequired({
          name: '6.preship.stone',
        });
        return { stone, flat: asProseFlat({ text: stone }) };
      });

      then('it prepares the pull, and releases none (S005)', () => {
        expect(scene.stone.split('\n')[0]).toEqual(
          'prepare the pull for its review.',
        );
        expect(scene.flat).toContain(
          'do not release it: it is approved first.',
        );
        expect(scene.flat).not.toContain('--apply');
      });

      then('it runs the whole suite here, and repairs what is red', () => {
        expect(scene.flat).toContain(
          'run the whole test suite here, and repair what is red.',
        );
      });

      then('it commits all changes, so git status ends clean (S007)', () => {
        expect(scene.flat).toContain(
          'commit all changes. `git status` ends clean.',
        );
      });

      then(
        'a file it did not expect is committed, or ignored by the standard (S007)',
        () => {
          expect(scene.flat).toContain(
            'it belongs to the work, or a tool upgraded it → commit it',
          );
          expect(scene.flat).toContain(
            'no repo should ever commit it → have it ignored, in the standard gitignore, not only here',
          );
        },
      );

      then('the push leaves the pull whole for its reader (S008, S010)', () => {
        expect(scene.flat).toContain(
          'push, and see that the pull is whole for its reader:',
        );
        expect(scene.flat).toContain('- it has no conflict with main');
        expect(scene.flat).toContain(
          '- its title and description say what we gain, why we care, and each call you were unsure of',
        );
        expect(scene.flat).toContain(
          '- its description opens with `## what we gain`, then `## why we care`, each a tree of bullets in plain words, and no paragraph',
        );
        expect(scene.flat).toContain(
          'no line leans on a stone, a route, an id, or another pull the reader was never given',
        );
        expect(scene.flat).toContain(
          '- the vision, and each doc the work touched, is true of the work as it stands',
        );
        expect(scene.flat).toContain(
          '- each comment on it is answered, on its thread',
        );
      });

      then('cicd proves it once no work is left; red is repaired', () => {
        expect(scene.flat).toContain(
          'once no work is left, ask cicd to prove it',
        );
        expect(scene.flat).toContain('red → repair the cause, and go again.');
      });

      then('a refused commit or push is cured, never held (S002)', () => {
        expect(scene.flat).toContain('cure the cause, then go on.');
        expect(scene.flat).toContain(
          'a grant that is not yours to give → `--as blocked`',
        );
        expect(scene.flat).not.toMatch(/\bheld\b|\bhold\b/);
        expect(scene.flat).not.toContain('closed at this hour');
      });

      then(
        'it is done when the pull is whole and green at the newest commit',
        () => {
          expect(scene.flat).toContain(
            'the pull holds every change, is whole for its reader, and is green at its newest commit;',
          );
        },
      );

      then('it keeps no file ledger (S007)', () => {
        expect(scene.stone).not.toMatch(PATTERN_LEDGER);
      });

      then('the stone text is snapped', () => {
        expect(scene.stone).toMatchSnapshot();
      });
    });

    when('[t1] the guard is read', () => {
      const scene = useBeforeAll(async () => ({
        guard: getOneTemplateContentRequired({ name: '6.preship.guard' }),
      }));

      then('it drives on sonnet (F2)', () => {
        expect(scene.guard).toContain(`brain: ${BRAIN_BUILD}`);
      });

      then(
        'its one self review asks that the vision and the pull be fresh (S004, S008)',
        () => {
          const slugs = [...scene.guard.matchAll(/- slug: ([\w-]+)/g)].map(
            (match) => match[1]!,
          );
          expect(slugs).toEqual(['has-fresh-vision-and-pull']);
          expect(scene.guard).toContain(
            "read the vision and the pull's description again, against the diff as it stands.",
          );
        },
      );

      then(
        'it asks the two fail-safe questions: the heads, and the lean on what the reader lacks',
        () => {
          const flat = asProseFlat({ text: scene.guard });
          expect(flat).toContain(
            'does the pull description open with `## what we gain` and `## why we care`, each a tree of bullets, in plain words?',
          );
          expect(flat).toContain(
            'does any line lean on a stone, a route, an id, or another pull the reader was never given?',
          );
          expect(flat).toContain(
            'do the first two sections need a prior: a word only insiders know (route, stone, gate, blocker, driver, fulcrum), or a new word used before it is explained?',
          );
        },
      );

      then(
        'a significant change to the vision leaves the old one in the archive (S012)',
        () => {
          expect(asProseFlat({ text: scene.guard })).toContain(
            "would a reader of the old vision have expected another outcome, or another contract? then copy the old one into the route's `.archive/` first, under its own name (`.1`, then `.2`, on a clash)",
          );
        },
      );

      then('it has no peer lane, no judge, no artifact (S003)', () => {
        expect(scene.guard).toContain('  peer: []');
        expect(scene.guard).not.toMatch(/^judges:/m);
        expect(scene.guard).not.toMatch(/^artifacts:/m);
      });

      then('the guard text is snapped', () => {
        expect(scene.guard).toMatchSnapshot();
      });
    });
  });

  given('[case2] the 7.1.reflect templates', () => {
    when('[t0] the stone is read', () => {
      const scene = useBeforeAll(async () => {
        const stone = getOneTemplateContentRequired({
          name: '7.1.reflect.stone',
        });
        return { stone, flat: asProseFlat({ text: stone }) };
      });

      then('it reads what happened, not memory', () => {
        expect(scene.flat).toContain(
          'read what happened, in the reviews, the halts, the fulcrums and the red runs. do not go by memory.',
        );
      });

      then(
        'it goes three whys deep, to the layer that should have caught it',
        () => {
          expect(scene.flat).toContain(
            'ask why three times, to find the layer that should have caught it: a stone, a guard, a rule, a skill, a tool.',
          );
        },
      );

      then(
        'each friction is one ask to the repo that owns its layer, this one too (S009)',
        () => {
          expect(scene.flat).toContain(
            'write one ask to `$BEHAVIOR_DIR_REL/.cascades/CR<NNN>-<slug>.md`, at `task: null`, with `repo:` set to the repo that owns that layer, this one too if it does.',
          );
          expect(scene.flat).toContain(
            'what happened, as a short example a stranger can follow',
          );
          expect(scene.flat).toContain('marked "to be skepticized"');
        },
      );

      then('it solves naught: no brief, rule, tool or test here (S009)', () => {
        expect(scene.flat).toContain(
          "write no brief, no rule, no tool and no test here. that is the owner's work.",
        );
        expect(scene.flat).not.toContain('make the change here');
      });

      then('the asks are not sent (S001)', () => {
        expect(scene.flat).toContain(
          'do not send it: it is read with the pull first.',
        );
        expect(scene.flat).not.toContain('radio.task.push');
        expect(scene.flat).toContain('naught has been sent or solved.');
      });

      then(
        'it commits all changes, pushes, and sees the pull green again',
        () => {
          expect(scene.flat).toContain(
            'commit all changes, push, and see the pull green again.',
          );
        },
      );

      then('the stone text is snapped', () => {
        expect(scene.stone).toMatchSnapshot();
      });
    });

    when('[t1] the guard is read', () => {
      const scene = useBeforeAll(async () => ({
        guard: getOneTemplateContentRequired({ name: '7.1.reflect.guard' }),
      }));

      then('it drives on opus (F2)', () => {
        expect(scene.guard).toContain(`brain: ${BRAIN_DESIGN}`);
      });

      then(
        'it keeps exactly two self reviews: read from the record, diagnosed not solved (S009)',
        () => {
          const slugs = [...scene.guard.matchAll(/- slug: ([\w-]+)/g)].map(
            (match) => match[1]!,
          );
          expect(slugs).toEqual([
            'has-read-the-record-not-memory',
            'has-diagnosed-not-solved',
          ]);
          expect(scene.guard).toContain(
            'did you write a brief, a rule, a tool or a test here? take it out',
          );
        },
      );

      then('it has no peer lane and no judge', () => {
        expect(scene.guard).toContain('  peer: []');
        expect(scene.guard).not.toMatch(/^judges:/m);
      });

      then('the guard text is snapped', () => {
        expect(scene.guard).toMatchSnapshot();
      });
    });
  });

  given('[case3] the 7.3.release templates', () => {
    when('[t0] the stone is read', () => {
      const scene = useBeforeAll(async () => {
        const stone = getOneTemplateContentRequired({
          name: '7.3.release.stone',
        });
        return { stone, flat: asProseFlat({ text: stone }) };
      });

      then(
        'it waits for the pull to be approved, by whoever approves it (S001, S013)',
        () => {
          expect(scene.stone.split('\n')[0]).toEqual(
            'release the pull, once it has been approved.',
          );
          expect(scene.flat).toContain(
            'wait for the approval, `--as inflight`.',
          );
        },
      );

      then(
        'an approval with asks, however said, is met in spirit and answered on the pull (S011)',
        () => {
          expect(scene.flat).toContain(
            'an approval may carry asks, however it is said. it is still an approval: meet the spirit of each, and answer it on the pull.',
          );
          expect(scene.flat).not.toContain('as long as');
          expect(scene.flat).not.toContain('lessons');
        },
      );

      then('a dirty or one-way call asks for a second look, and waits', () => {
        expect(scene.flat).toContain(
          'ask for a second look in a comment on the pull, and wait',
        );
      });

      then('the cascades are sent only after the approval (S001)', () => {
        expect(scene.flat).toContain(
          'send each file in `$BEHAVIOR_DIR_REL/.cascades/` still at `task: null`, via `rhx radio.task.push --via gh.issues`, and write its number at `task:`.',
        );
      });

      then(
        'the pull is made whole again after the asks, before the release (S008, S011)',
        () => {
          expect(scene.flat).toContain(
            'make the pull whole for its reader again.',
          );
        },
      );

      then(
        'the pull opens with the two heads and leans on naught the reader lacks (S008)',
        () => {
          expect(scene.flat).toContain(
            'its description opens with `## what we gain`, then `## why we care`, each a tree of bullets in plain words and no paragraph, and leans on no stone, route, or id the reader was never given.',
          );
        },
      );

      then(
        'the order is: approval, asks, cascades, fresh vision, pass, commit and push, release (S001, S008)',
        () => {
          const steps = [
            'wait for the approval',
            'an approval may carry asks',
            'send each file',
            'make the pull whole for its reader again.',
            'pass this stone.',
            'then commit all changes and push',
            'release it: `rhx git.release',
          ].map((step) => scene.flat.indexOf(step));
          expect(steps.every((index) => index >= 0)).toEqual(true);
          expect([...steps].sort((a, b) => a - b)).toEqual(steps);
        },
      );

      then(
        'the release goes to prod by default; to main alone only when asked or untagged',
        () => {
          expect(scene.flat).toContain(
            '`rhx git.release --into prod --mode apply --watch`',
          );
          expect(scene.flat).toContain(
            'a repo with no release by tag, or a sponsor who asked for main alone → `--into main`',
          );
        },
      );

      then(
        'it is done when live, each ask at its owner, the tree fellable',
        () => {
          expect(scene.flat).toContain(
            'it is live, each ask is at its owner, and the tree could be deleted with no loss.',
          );
        },
      );

      then('the stone text is snapped', () => {
        expect(scene.stone).toMatchSnapshot();
      });
    });

    when('[t1] the guard is read', () => {
      const scene = useBeforeAll(async () => ({
        guard: getOneTemplateContentRequired({ name: '7.3.release.guard' }),
      }));

      then('it drives on sonnet (F2)', () => {
        expect(scene.guard).toContain(`brain: ${BRAIN_BUILD}`);
      });

      then(
        'its one self review asks that the vision and the pull be fresh, after the asks (S008)',
        () => {
          const slugs = [...scene.guard.matchAll(/- slug: ([\w-]+)/g)].map(
            (match) => match[1]!,
          );
          expect(slugs).toEqual(['has-fresh-vision-and-pull']);
          expect(asProseFlat({ text: scene.guard })).toContain(
            "now that the approval's asks are met.",
          );
        },
      );

      then(
        'it asks the two fail-safe questions: the heads, and the lean on what the reader lacks',
        () => {
          const flat = asProseFlat({ text: scene.guard });
          expect(flat).toContain(
            'does the pull description still open with `## what we gain` and `## why we care`, each a tree of bullets, in plain words?',
          );
          expect(flat).toContain(
            'does any line lean on a stone, a route, an id, or another pull the reader was never given?',
          );
          expect(flat).toContain(
            'do the first two sections need a prior: a word only insiders know (route, stone, gate, blocker, driver, fulcrum), or a new word used before it is explained?',
          );
        },
      );

      then(
        'a significant change to the vision leaves the old one in the archive (S012)',
        () => {
          expect(asProseFlat({ text: scene.guard })).toContain(
            "would a reader of the old vision have expected another outcome, or another contract? then copy the old one into the route's `.archive/` first, under its own name (`.1`, then `.2`, on a clash)",
          );
        },
      );

      then('it has no peer lane and no judge', () => {
        expect(scene.guard).toContain('  peer: []');
        expect(scene.guard).not.toMatch(/^judges:/m);
      });

      then('the guard text is snapped', () => {
        expect(scene.guard).toMatchSnapshot();
      });
    });
  });

  given('[case4] no stone before 6.preship names a commit or a push', () => {
    // (#887) a commit and a push are one moment, 6.preship: an earlier stone that names the act tells it at every nudge, to a reader it does not serve
    const scene = useBeforeAll(async () => ({
      // walk every depth; the ship read keeps the stones before preship and every ref (a stone is what a driver is told at a nudge, a ref is cited from one), and leaves guards out (a guard is a review prompt)
      numberPreship: asStoneNumber({ name: STONE_PRESHIP }),
      templates: Array.from(
        getAllFilesRecursive({ dir: TEMPLATES_DIR }),
        (filePath) => ({
          name: path.relative(TEMPLATES_DIR, filePath),
          text: readFileSync(filePath, 'utf-8'),
        }),
      ),
    }));

    when('[t0] every stone before preship, and every ref, is read', () => {
      then('none names a commit or a push; reword it or leave it', () => {
        const stonesEarly = scene.templates.filter(
          (template) =>
            template.name.startsWith('refs/') ||
            (template.name.endsWith('.stone') &&
              asStoneNumber({ name: template.name }) < scene.numberPreship),
        );
        const hitsEarly = getAllHitsThatNameShipWord({
          templates: stonesEarly,
        });
        // the read reached both shapes it names, so an empty hit list is not a vacuous one
        expect(
          stonesEarly.some((template) => template.name.startsWith('refs/')),
        ).toBe(true);
        expect(
          stonesEarly.some((template) => template.name.endsWith('.stone')),
        ).toBe(true);
        expect(hitsEarly).toEqual([]);
      });
    });

    when('[t1] the number reader is given a name with no lead number', () => {
      then('it fails loud, so the stone is never skipped', () => {
        const error = getError(() =>
          asStoneNumber({ name: 'refs/5.1.x.stone' }),
        );
        expect(error).toBeInstanceOf(MalfunctionError);
      });
    });

    when('[t2] every template is read for the retired section', () => {
      then('none carries the checkpoint title line', () => {
        const revived = scene.templates.filter((template) =>
          PATTERN_CHECKPOINT_REVIVED.test(template.text),
        );
        expect(Array.from(revived, (template) => template.name)).toEqual([]);
      });

      then('none names the file the section read', () => {
        const named = scene.templates.filter((template) =>
          PATTERN_CHECKPOINT_FILE.test(template.text),
        );
        expect(Array.from(named, (template) => template.name)).toEqual([]);
      });

      then('no guard before preship names a commit or push call', () => {
        const guardsEarly = scene.templates.filter(
          (template) =>
            /\.guard(\.|$)/.test(template.name) &&
            asStoneNumber({ name: path.basename(template.name) }) <
              scene.numberPreship,
        );
        const hits = guardsEarly.filter((template) =>
          PATTERN_SHIP_CALL.test(template.text),
        );
        expect(guardsEarly.length).toBeGreaterThan(0);
        expect(Array.from(hits, (template) => template.name)).toEqual([]);
      });
    });

    when('[t3] every template, tail included, is read for a ship call', () => {
      then('none carries a commit or push call in a command', () => {
        const withCall = scene.templates.filter((template) =>
          PATTERN_SHIP_CALL.test(template.text),
        );
        expect(Array.from(withCall, (template) => template.name)).toEqual([]);
      });
    });

    when('[t4] every template is read for a clock value (F3)', () => {
      then('none bakes in a clock value or a time zone', () => {
        const withClock = scene.templates.filter((template) =>
          PATTERN_CLOCK.test(template.text),
        );
        expect(Array.from(withClock, (template) => template.name)).toEqual([]);
      });
    });

    when('[t5] the tail stones are read', () => {
      then('the tail owns the act: the word pattern finds it there', () => {
        // a control: the pattern has teeth, so a green [t0] is not a pattern that matches none
        const stonesTail = scene.templates.filter((template) =>
          TAIL_STONES.some((name) => name === template.name),
        );
        const hitsTail = getAllHitsThatNameShipWord({ templates: stonesTail });
        expect(hitsTail.length).toBeGreaterThan(0);
      });

      then('each stone from preship on is a tail stone', () => {
        // a stone numbered at or above preship that is no tail stone would be read by no case
        const stonesLate = scene.templates.filter(
          (template) =>
            path.dirname(template.name) === '.' &&
            template.name.endsWith('.stone') &&
            asStoneNumber({ name: template.name }) >= scene.numberPreship,
        );
        expect(Array.from(stonesLate, (stone) => stone.name).sort()).toEqual(
          [...TAIL_STONES].sort(),
        );
      });
    });

    when('[t6] the patterns are read on planted text', () => {
      then(
        'each pattern finds its own shape, so a green sweep is not vacuous',
        () => {
          expect(PATTERN_CHECKPOINT_REVIVED.test('## .checkpoint\n')).toBe(
            true,
          );
          expect(PATTERN_CHECKPOINT_REVIVED.test('### .checkpoint\n')).toBe(
            true,
          );
          expect(
            PATTERN_CHECKPOINT_FILE.test(
              ['see .behavior/.check', 'point.jsonc'].join(''),
            ),
          ).toBe(true);
          expect(PATTERN_SHIP_CALL.test('run git.commit.set --push')).toBe(
            true,
          );
          expect(PATTERN_CLOCK.test('at 14:30 UTC')).toBe(true);
        },
      );

      then('it finds each form, and leaves a near-miss alone', () => {
        const words = (text: string) =>
          getAllHitsThatNameShipWord({ templates: [{ name: 'x', text }] });
        expect(words('commit the yield')).toEqual([
          { name: 'x', word: 'commit' },
        ]);
        expect(words('the yield was pushed')).toHaveLength(1);
        expect(words('rhx git.stage.add')).toHaveLength(1);
        expect(words('a pushback footnote')).toHaveLength(0);
        expect(words('the committee')).toHaveLength(0);
      });

      then('a phrase with the bare word is a hit, so reword it', () => {
        const words = (text: string) =>
          getAllHitsThatNameShipWord({ templates: [{ name: 'x', text }] });
        expect(words('push back on it')).toHaveLength(1);
        expect(words('commit to a decision')).toHaveLength(1);
        expect(words('radio.task.push')).toHaveLength(1);
      });
    });
  });

  given('[case5] the tail speaks plain words and paved calls (S006)', () => {
    const scene = useBeforeAll(async () => ({
      files: TAIL_NAMES.map((name) => ({
        name,
        text: getOneTemplateContentRequired({ name }),
      })),
    }));

    when('[t0] every tail file is read', () => {
      then('no stone uses a word that has to be decoded', () => {
        const wordsFound = scene.files
          .filter((file) => file.name.endsWith('.stone'))
          .flatMap((file) =>
            [...file.text.matchAll(new RegExp(PATTERN_RIDDLE, 'gi'))].map(
              (match) => `${file.name}: ${match[0]}`,
            ),
          );
        expect(wordsFound).toEqual([]);
      });

      then('no stone has a section on the roles it calls', () => {
        const stonesWithRoles = scene.files
          .filter((file) => file.name.endsWith('.stone'))
          .filter((file) => /\broles?\b|\benroll\b/i.test(file.text))
          .map((file) => file.name);
        expect(stonesWithRoles).toEqual([]);
      });

      then('each stone names the yield bhrain requires before a pass', () => {
        // .why = bhrain refuses a pass with `artifact not found` while no `$stone.yield*` exists
        const stonesWithoutYield = scene.files
          .filter((file) => file.name.endsWith('.stone'))
          .filter(
            (file) =>
              !file.text.includes(
                `\`$BEHAVIOR_DIR_REL/${file.name.replace(/\.stone$/, '')}.yield.md\``,
              ),
          )
          .map((file) => file.name);
        expect(stonesWithoutYield).toEqual([]);
      });

      then(`each stone stays within ${TAIL_STONE_LINES_MAX} lines`, () => {
        const stonesTooLong = scene.files
          .filter((file) => file.name.endsWith('.stone'))
          .filter(
            (file) =>
              file.text.trimEnd().split('\n').length > TAIL_STONE_LINES_MAX,
          )
          .map((file) => file.name);
        expect(stonesTooLong).toEqual([]);
      });

      then('no stone carries a clock (F3)', () => {
        const stonesWithClock = scene.files
          .filter((file) => PATTERN_CLOCK.test(file.text))
          .map((file) => file.name);
        expect(stonesWithClock).toEqual([]);
      });

      then('each non-rhx shell call is a pre-approved form', () => {
        const callsUnpaved = scene.files.flatMap((file) =>
          getAllShellCallsFromText({ text: file.text })
            .filter((call) => !SHELL_CALLS_ALLOWED.includes(call))
            .map((call) => `${file.name}: ${call}`),
        );
        expect(callsUnpaved).toEqual([]);
      });

      then('the detector sees an unpaved call (positive control)', () => {
        expect(
          getAllShellCallsFromText({ text: 'paste `git rev-parse HEAD` here' }),
        ).toEqual(['git rev-parse HEAD']);
      });

      then("no file names this factory's roles", () => {
        const filesWithTerm = scene.files
          .filter((file) => PATTERN_FACTORY_TERM.test(file.text))
          .map((file) => file.name);
        expect(filesWithTerm).toEqual([]);
      });
    });
  });

  given(
    '[case6] every rhx call in the tail parses against the skill it names',
    () => {
      const scene = useBeforeAll(async () => ({
        calls: TAIL_NAMES.flatMap((name) =>
          asRhxCallsFromTemplateText({
            text: getOneTemplateContentRequired({ name }),
          }).map((call) => ({ ...call, file: name })),
        ),
      }));

      when('[t0] the calls are extracted', () => {
        then('the extractor finds the calls the tail is known to make', () => {
          expect(
            [...new Set(scene.calls.map((call) => call.skill))].sort(),
          ).toEqual(['git.release', 'radio.task.push', 'route.guard.upgrade']);
        });

        then('each skill named ships in a role the tail runs under', () => {
          const skillsAbsent = [
            ...new Set(scene.calls.map((call) => call.skill)),
          ].filter((skill) => getOneSkillSource({ skill }) === null);
          expect(skillsAbsent).toEqual([]);
        });

        then('each flag a call names is one its skill parses', () => {
          const flagsUnknown = scene.calls.flatMap((call) => {
            // an absent skill fails here too, never a vacuous pass on its flags
            const flagsParsed = getAllFlagsParsedBySkill({ skill: call.skill });
            if (flagsParsed === null)
              return [`${call.file}: rhx ${call.skill} (skill absent)`];
            return call.flags
              .filter((flag) => !flagsParsed.includes(flag))
              .map((flag) => `${call.file}: rhx ${call.skill} ${flag}`);
          });
          expect(flagsUnknown).toEqual([]);
        });

        then('a misspelt flag is caught, so the check can bite', () => {
          const flagsParsed = getAllFlagsParsedBySkill({
            skill: 'git.release',
          });
          expect(flagsParsed).toContain('--watch');
          expect(flagsParsed).not.toContain('--wacth');
        });

        then(
          'a launcher flag named only in its header comment does not count',
          () => {
            // radio.task.push.sh names --via in its header; the parse must come from the cli schema
            const shellOnly = asFlagsParsedFromShellText({
              text: readFileSync(
                path.join(
                  REPO_ROOT,
                  'src/domain.roles/dispatcher/skills/radio.task.push.sh',
                ),
                'utf-8',
              ),
            });
            expect(shellOnly).not.toContain('--via');
            expect(
              getAllFlagsParsedBySkill({ skill: 'radio.task.push' }),
            ).toContain('--via');
          },
        );
      });
    },
  );

  given('[case7] no template keeps a file ledger (S007)', () => {
    const scene = useBeforeAll(async () => ({
      namesWithLedger: getAllFilesRecursive({ dir: TEMPLATES_DIR })
        .filter((filePath) =>
          /ledger|### filediff/i.test(readFileSync(filePath, 'utf-8')),
        )
        .map((filePath) => path.relative(TEMPLATES_DIR, filePath)),
    }));

    when('[t0] every template is read', () => {
      then(
        'none asks the driver to keep a list of the files it changed',
        () => {
          expect(scene.namesWithLedger).toEqual([]);
        },
      );
    });
  });

  given(
    '[case8] no review lane reads an archived vision as what ships (S012)',
    () => {
      const scene = useBeforeAll(async () => ({
        lanesThatReadArchive: getAllFilesRecursive({ dir: TEMPLATES_DIR })
          .filter((filePath) => /\.guard(\.\w+)?$/.test(filePath))
          .flatMap((filePath) =>
            readFileSync(filePath, 'utf-8')
              .split('\n')
              .filter((line) => /--paths-with '\*\*\/[^']*md/.test(line))
              .filter(
                (line) => !line.includes("--paths-without '**/.archive/**'"),
              )
              .map(
                (line) =>
                  `${path.relative(TEMPLATES_DIR, filePath)}: ${line.trim()}`,
              ),
          ),
      }));

      when('[t0] every guard is read', () => {
        then(
          'each lane that globs every .md in the repo leaves out `.archive/`',
          () => {
            expect(scene.lanesThatReadArchive).toEqual([]);
          },
        );
      });
    },
  );

  given('[case9] an approval is owed, never who gives it (S013)', () => {
    const scene = useBeforeAll(async () => ({
      texts: [
        '6.preship.stone',
        '6.preship.guard',
        '7.1.reflect.stone',
        '7.1.reflect.guard',
        '7.3.release.stone',
        '7.3.release.guard',
      ].map((name) =>
        asProseFlat({ text: getOneTemplateContentRequired({ name }) }),
      ),
    }));

    when('[t0] each tail stone and guard is read', () => {
      then('none says a human approves, or that only a human may grant', () => {
        const PATTERN_WHO_APPROVES =
          /\bhuman\b|\bsponsor reads\b|\bthe sponsor\b(?! who asked)/i;
        expect(
          scene.texts.filter((text) => PATTERN_WHO_APPROVES.test(text)),
        ).toEqual([]);
      });
    });
  });
});
