/**
 * .what = clamps that every `rhx <verb>` a role's briefs cite is a verb a
 *         consumer can run
 *
 * .why  = a brief that tells a seat to run a verb no package ships sends it to
 *         `skill not found` on a rule it is told is a blocker. the cite reads
 *         fine in review and fails only at the keyboard of a stranger.
 *
 *         this is the defect a promotion breeds: a role lifted from one repo
 *         carries that repo's seat-local tools by name. the collaborator's
 *         delegate briefs named `rhx goal.tree`, a tool its source keeps under its own
 *         `repo=.this/` — no package ships it, so every consumer would meet it
 *         as a dead command.
 *
 * .how  = every cite in a role's briefs, resolved against what a seat that
 *         enrolls that role is sure to hold:
 *         - rhachet's own commands (`init`, `run`, `enroll`, …)
 *         - the role's own skills (`src/domain.roles/<role>/skills`), plus those
 *           of each kin role it declares as a peer (`PEERS_OF_<ROLE>`)
 *         - the skills each `rhachet-roles-*` PEER dependency ships. a
 *           devDependency is this repo's tool, never a consumer's
 *
 *         a cite is any of:
 *         - a `rhx <verb>` code span in prose (the backtick is what makes it a
 *           command; prose such as "rhx exits 126" names the binary)
 *         - a `rhx <verb>` at a token start inside a fence or an indented block
 *         - a `--skill <name>`, wherever it sits
 *
 * .note = every role dir sits in exactly one of `ROLES_CLAMPED` or
 *         `ROLES_UNCLAMPED`, so a new role is placed on purpose, never missed
 */
import { existsSync, readFileSync } from 'fs';
import { basename, join, relative } from 'path';
import { given, then, when } from 'test-fns';

import { getAllFilesRecursive } from './.test/getAllFilesRecursive';
import { getAllRoleDirs } from './.test/getAllRoleDirs';
import { getPeersByRole } from './.test/getPeersByRole';
import { getRoleRegistry } from './getRoleRegistry';

const DIR_ROLES = __dirname;
const DIR_REPO = join(__dirname, '..', '..');

/** the roles whose briefs this clamp grades */
const ROLES_CLAMPED = [
  'pioneer',
  'collaborator',
  'behaver',
  'decomposer',
  'dispatcher',
  'dreamer',
];

/**
 * the roles it does not grade yet, each with its debt
 * (`.dream/v2026_11_21.test.brief-skill-cites-clamps-the-supervisor.md`):
 * - supervisor: its briefs cite ~40 ehmpathy mechanic verbs (`grepsafe`,
 *   `teesafe`, `git.release`, …), a devDependency here, so a peer-only known
 *   set reds it until each cite names the role that ships it, or ehmpathy
 *   becomes a declared peer
 * - prioritizer: two briefs cite five supervisor verbs (`git.crew.poll`,
 *   `git.grove.saturation`, …) to mark the seam between the two seats, and a
 *   `+prioritizer` seat holds none of them. each owes a generic name, or the
 *   supervisor a declared peer
 */
const ROLES_UNCLAMPED = ['prioritizer', 'supervisor'];

/** rhachet's own commands, as `rhx --help` lists them */
const VERBS_RHACHET = [
  'init',
  'roles',
  'list',
  'run',
  'enroll',
  'actor',
  'clone',
  'keyrack',
  'ask',
  'act',
  'upgrade',
];

/** a lowercase verb in dot-joined segments */
const SOURCE_VERB = '([a-z][a-z0-9-]*(?:\\.[a-z0-9-]+)*)';

/** a `rhx <verb>` code span, the prose form of a cite */
const PATTERN_RHX_SPAN = new RegExp('`rhx ' + SOURCE_VERB, 'g');

/** a `rhx <verb>` at a token start, the code-block form of a cite */
const PATTERN_RHX_CODE = new RegExp(
  '(?:^|[\\s`\'"(|;&])rhx ' + SOURCE_VERB,
  'g',
);

/** a `--skill <name>` cite, the long form `rhachet run` takes */
const PATTERN_SKILL_FLAG = new RegExp('--skill ' + SOURCE_VERB, 'g');

/**
 * .what = the lines of a markdown text, split into code and prose
 * .why  = a fence or an indented block holds commands; prose holds only spans
 */
const asLinesByKind = (input: {
  text: string;
}): { code: string[]; prose: string[] } => {
  const lines = input.text.split('\n');
  const isFence = (line: string): boolean => /^\s*(```|~~~)/.test(line);
  const kinds = lines.reduce<{ inFence: boolean; kinds: ('code' | 'prose')[] }>(
    (acc, line) => {
      if (isFence(line))
        return { inFence: !acc.inFence, kinds: [...acc.kinds, 'code'] };
      const isIndented = /^( {4}|\t)/.test(line);
      return {
        inFence: acc.inFence,
        kinds: [...acc.kinds, acc.inFence || isIndented ? 'code' : 'prose'],
      };
    },
    { inFence: false, kinds: [] },
  ).kinds;
  return {
    code: lines.filter((_, index) => kinds[index] === 'code'),
    prose: lines.filter((_, index) => kinds[index] === 'prose'),
  };
};

/**
 * .what = the first capture of each match of a pattern, over a list of lines
 */
const getAllCapturesOfLines = (input: {
  lines: string[];
  pattern: RegExp;
}): string[] =>
  input.lines.flatMap((line) =>
    [...line.matchAll(input.pattern)].flatMap((m) => (m[1] ? [m[1]] : [])),
  );

/**
 * .what = every verb a markdown text cites
 * .why  = one read of the three cite forms, so the clamp grades them alike
 */
const getAllVerbsCited = (input: { text: string }): string[] => {
  const { code, prose } = asLinesByKind({ text: input.text });
  return [
    ...getAllCapturesOfLines({ lines: prose, pattern: PATTERN_RHX_SPAN }),
    ...getAllCapturesOfLines({ lines: code, pattern: PATTERN_RHX_CODE }),
    ...getAllCapturesOfLines({
      lines: [...prose, ...code],
      pattern: PATTERN_SKILL_FLAG,
    }),
  ];
};

/**
 * .what = the invokable skill names a dir of role packages ships
 * .why  = a skill's name is its file's basename, less `.sh`. a sourced lib
 *         (`work/`, `*.operations`, `output`) and a test fixture are no verb
 */
const getAllSkillNames = (input: { dir: string }): string[] =>
  getAllFilesRecursive({ dir: input.dir })
    .filter((path) => path.includes('/skills/') && path.endsWith('.sh'))
    .filter((path) => !/\/skills\/(.*\/)?(work|\.test)\//.test(path))
    .map((path) => basename(path, '.sh'))
    .filter((name) => !/(\.operations|^output|^_)/.test(name));

/**
 * .what = the role packages a consumer is sure to hold beside this one
 * .why  = a peer dependency is declared to the consumer; a devDependency is not
 */
const getAllPackagesPeer = (): string[] =>
  asPackagesPeerOfManifest({
    manifest: JSON.parse(readFileSync(join(DIR_REPO, 'package.json'), 'utf8')),
  });

/**
 * .what = the role packages a package.json declares as peers
 * .note = a cast at the boundary: package.json is json this repo writes, read loosely
 */
const asPackagesPeerOfManifest = (input: { manifest: unknown }): string[] =>
  Object.keys(
    (input.manifest as { peerDependencies?: Record<string, string> })
      .peerDependencies ?? {},
  ).filter((name) => name.startsWith('rhachet-roles-'));

/**
 * .what = the verbs one brief file cites
 */
const getAllVerbsCitedOfFile = (input: { path: string }): string[] =>
  getAllVerbsCited({ text: readFileSync(input.path, 'utf8') });

/**
 * .what = the skills a consumer holds beside this package, whatever it enrolls
 * .why  = rhachet's own commands, and each peer role package's dist
 */
/**
 * .what = the dist dirs of the peer role packages this repo has installed
 * .why  = a declared peer may sit absent from node_modules; only the extant dirs hold verbs
 */
const getAllDirsPeerExtant = (): string[] =>
  getAllPackagesPeer()
    .map((name) => join(DIR_REPO, 'node_modules', name, 'dist'))
    .filter((dir) => existsSync(dir));

const getAllVerbsForeign = (): string[] => {
  const dirsPeer = getAllDirsPeerExtant();
  return [
    ...VERBS_RHACHET,
    ...dirsPeer.flatMap((dir) => getAllSkillNames({ dir })),
  ];
};

/**
 * .what = the skills a seat that enrolls one role of this package can run
 * .why  = a seat enrolled as `+<role>` holds that role's skills, and a kin
 *         role's skills only when it declares that kin as a peer. a cite of an
 *         undeclared kin's verb is the dead command a promotion breeds, so it
 *         is graded per role, never against the whole package
 */
const getAllVerbsKnownOfRole = (input: {
  role: string;
  peersByRole: ReturnType<typeof getPeersByRole>;
}): Set<string> => {
  const kinDeclared = (input.peersByRole[input.role] ?? [])
    .filter((peer) => peer.repo === 'bhuild')
    .map((peer) => peer.role);
  return new Set([
    ...getAllVerbsForeign(),
    ...[input.role, ...kinDeclared].flatMap((role) =>
      getAllSkillNames({ dir: join(DIR_ROLES, role) }),
    ),
  ]);
};

/**
 * .what = each (file, verb) where a clamped role cites a verb its seat lacks
 * .why  = the `then` reads as one claim; the walk and the match live here
 */
const getAllVerbsUnshipped = (input: {
  roles: string[];
  peersByRole: ReturnType<typeof getPeersByRole>;
}): { file: string; verb: string; fix: string }[] =>
  input.roles.flatMap((role) => {
    const verbsKnown = getAllVerbsKnownOfRole({
      role,
      peersByRole: input.peersByRole,
    });
    return getAllFilesRecursive({ dir: join(DIR_ROLES, role) })
      .filter((path) => /\.md(\.min)?$/.test(path))
      .flatMap((path) =>
        getAllVerbsCitedOfFile({ path })
          .filter((verb) => !verbsKnown.has(verb))
          .map((verb) => ({
            file: relative(DIR_ROLES, path),
            verb,
            fix: `declare the role that ships ${verb} as a peer of ${role}, or name the tool generically, in ${relative(DIR_ROLES, path)}`,
          })),
      );
  });

describe('briefSkillCites', () => {
  given('[case1] the briefs of each clamped role', () => {
    when('[t0] each verb they cite is looked up', () => {
      const peersByRole = getPeersByRole({ roles: getRoleRegistry().roles });
      const verbsOfCollaborator = getAllVerbsKnownOfRole({
        role: 'collaborator',
        peersByRole,
      });

      then('the known set holds the verbs a consumer meets', () => {
        // ANTI-VACUITY: an empty set would fail every cite; a set short of the
        // peers would pass none. pin one verb from each source
        expect(verbsOfCollaborator.has('enroll')).toEqual(true);
        expect(verbsOfCollaborator.has('collaborator.peer.check')).toEqual(
          true,
        );
        expect(verbsOfCollaborator.has('goal.memory.set')).toEqual(true);
      });

      then('the known set holds no lib and no devDependency verb', () => {
        expect(verbsOfCollaborator.has('output')).toEqual(false);
        expect(verbsOfCollaborator.has('crewwork')).toEqual(false);
        expect(verbsOfCollaborator.has('git.repo.test')).toEqual(false);
      });

      then('the known set holds no undeclared kin verb', () => {
        // the collaborator declares no bhuild kin, so the dispatcher's push and
        // the pioneer's check are absent from a `+collaborator` seat
        expect(verbsOfCollaborator.has('radio.task.push')).toEqual(false);
        expect(verbsOfCollaborator.has('pioneer.peer.check')).toEqual(false);
      });

      then('every cited verb ships to the seat that enrolls the role', () => {
        expect(
          getAllVerbsUnshipped({ roles: ROLES_CLAMPED, peersByRole }),
        ).toEqual([]);
      });
    });
  });

  given('[case2] every role dir this package ships', () => {
    when('[t0] each is placed against the clamp', () => {
      then('each sits in exactly one of clamped or unclamped', () => {
        expect([...ROLES_CLAMPED, ...ROLES_UNCLAMPED].sort()).toEqual(
          getAllRoleDirs({ dir: DIR_ROLES }),
        );
      });
    });
  });

  given('[case3] the three cite forms', () => {
    when('[t0] a text holds each form', () => {
      then(
        'a span, a fenced line, an indented line, and a --skill are read',
        () => {
          const text = [
            'run `rhx a.span` now',
            '```sh',
            'rhx a.fence --flag',
            '```',
            '    rhx a.indent',
            'or rhachet run --skill a.flag',
            'prose: rhx exits 126, no cite',
          ].join('\n');
          expect(getAllVerbsCited({ text }).sort()).toEqual(
            ['a.fence', 'a.flag', 'a.indent', 'a.span'].sort(),
          );
        },
      );
    });
  });
});
