import { execFileSync } from 'child_process';
import * as fs from 'fs';
import * as path from 'path';
import { genTempDir } from 'test-fns';

const REPO = 'sandpine/svc-lessons';
const BRANCH = 'beav/feat-lesson-reminders';
const ROUTE = '.behavior/v2026_12_01.feat-lesson-reminders';
const PASSAGE = `${ROUTE}/.route/passage.jsonl`;

/**
 * .what = a crew's tree, on disk: a clone on its branch, a route one stone in, and an open pull
 * .why = a roadmap moves only when a tree it names moves, so a test of that move needs a tree;
 *        this one is read with real git and no network
 * .note = `gh` is a shim that answers the pull list and the pull's review comments, and git reads
 *         github.com from the clones dir, so no call leaves this host. a skill given `clones` reads
 *         the clone; one given an empty clones dir reads the same tree as origin, over git
 * .note = `setGithub` moves what github says next: down answers every call with a 502, and
 *         comments are what a reviewer left on the pull; a pulse reads both between two runs
 * .note = `setStonePassed` is the crew at work: it passes a stone and commits, so the head moves.
 *         `setPassageServed` withholds the one file that records it: git hands a partial clone each
 *         file on its own, so a head can arrive and a file of it be refused, as on a real outage
 * .note = `setPassageTorn` leaves a merge conflict marker in that record, as a rebase cut short does.
 *         `setStonesUnlaid` takes the crew back to the moment its route is bound, with no stone in it
 * .note = `setDreamGone` leaves a dream link in the route whose target was renamed away.
 *         `setCloneUnread` points the clone at a git dir that is gone, so git refuses every read of it
 */
export const genCrewTreeOnDisk = (input: {
  slug: string;
}): {
  tree: { repo: string; branch: string };
  clones: string;
  bin: string;
  env: Record<string, string>;
  setGithub: (input: { down: boolean; comments: object[] }) => void;
  setStonePassed: (input: { stone: string }) => void;
  setPassageServed: (input: { served: boolean }) => void;
  setPassageTorn: () => void;
  setStonesUnlaid: () => void;
  setDreamGone: () => void;
  setCloneUnread: () => void;
  setPull: (input: { isDraft: boolean }) => void;
} => {
  const clones = genTempDir({ slug: `${input.slug}-clones` });
  const clone = path.join(clones, REPO);
  fs.mkdirSync(path.join(clone, ROUTE, '.route'), { recursive: true });

  // a route of three stones
  const stones = ['1.vision', '4.1.roadmap', '5.1.execution'];
  for (const stone of stones)
    fs.writeFileSync(path.join(clone, ROUTE, `${stone}.stone`), `${stone}\n`);

  // the clone, on the crew's branch, and its `.git` where a read of github.com lands
  // the commit date is pinned, since a read of origin prints the day the tree was pushed
  const git = (args: string[]): string =>
    String(
      execFileSync('git', ['-C', clone, ...args], {
        stdio: 'pipe',
        env: {
          ...process.env,
          GIT_AUTHOR_DATE: '2026-12-04T12:00:00Z',
          GIT_COMMITTER_DATE: '2026-12-04T12:00:00Z',
        },
      }),
    ).trim();
  git(['init', '--quiet']);
  git(['checkout', '--quiet', '-B', BRANCH]);
  // serve a partial clone, as github does
  git(['config', 'uploadpack.allowFilter', 'true']);
  git(['config', 'uploadpack.allowAnySHA1InWant', 'true']);
  fs.symlinkSync(path.join(clone, '.git'), `${clone}.git`);

  // a stone passed, and committed; the first is passed from the start
  const setStonePassed = (passed: { stone: string }): void => {
    fs.appendFileSync(
      path.join(clone, PASSAGE),
      `${JSON.stringify({ stone: passed.stone, status: 'passed' })}\n`,
    );
    git(['add', '--all']);
    git([
      ...['-c', 'user.name=Test Human', '-c', 'user.email=human@example.com'],
      ...['commit', '--quiet', '--no-verify', '-m', `pass ${passed.stone}`],
    ]);
  };
  setStonePassed({ stone: '1.vision' });

  // the passage record of the head, withheld from a read of origin, or served to it again
  const setPassageServed = (next: { served: boolean }): void => {
    const blob = git(['rev-parse', `HEAD:${PASSAGE}`]);
    const file = path.join(
      clone,
      '.git/objects',
      blob.slice(0, 2),
      blob.slice(2),
    );
    if (next.served) fs.renameSync(`${file}.withheld`, file);
    if (!next.served) fs.renameSync(file, `${file}.withheld`);
  };

  // a line of the passage record that is no json, on disk alone
  const setPassageTorn = (): void =>
    fs.appendFileSync(path.join(clone, PASSAGE), '<<<<<<< HEAD\n');

  // the route as its bind leaves it: its dir on disk, with no stone and no record
  const setStonesUnlaid = (): void => {
    for (const stone of stones)
      fs.rmSync(path.join(clone, ROUTE, `${stone}.stone`));
    fs.writeFileSync(path.join(clone, PASSAGE), '');
  };

  // a dream the route links to, whose own file is no longer there
  const setDreamGone = (): void => {
    const dreams = path.join(clone, ROUTE, 'dreams');
    fs.mkdirSync(dreams, { recursive: true });
    fs.symlinkSync(
      '../../../.dream/v2026_12_03.fix.board-rack.md',
      path.join(dreams, 'v2026_12_03.fix.board-rack.md'),
    );
  };

  // a clone whose git dir is gone
  const setCloneUnread = (): void => {
    fs.renameSync(path.join(clone, '.git'), path.join(clone, '.git.aside'));
    fs.writeFileSync(path.join(clone, '.git'), 'gitdir: /nonesuch/lessons\n');
  };

  // the pull the crew opened: ready for review, or back to a draft
  const bin = genTempDir({ slug: `${input.slug}-bin` });
  const pulls = path.join(bin, 'pulls.json');
  const setPull = (next: { isDraft: boolean }): void => fs.writeFileSync(
    pulls,
    JSON.stringify([
      {
        number: 42,
        url: `https://github.com/${REPO}/pull/42`,
        state: 'OPEN',
        isDraft: next.isDraft,
        reviewDecision: '',
        statusCheckRollup: [],
        createdAt: '2026-12-04',
        headRefName: BRANCH,
        headRefOid: 'c0a57a1c0a57a1c0a57a1c0a57a1c0a57a1c0a57',
      },
    ]),
  );
  setPull({ isDraft: false });
  const down = path.join(bin, 'down');
  const comments = path.join(bin, 'comments.jsonl');
  fs.writeFileSync(comments, '');
  fs.writeFileSync(
    path.join(bin, 'gh'),
    [
      '#!/usr/bin/env bash',
      `if [[ -f '${down}' ]]; then echo 'HTTP 502: 502 Bad Gateway' >&2; exit 1; fi`,
      `if [[ "$1" == "pr" ]]; then cat '${pulls}'; fi`,
      // gh api --method GET repos/<org>/<repo>/pulls/<n>/comments
      `if [[ "$1" == "api" && "$4" == */pulls/*/comments ]]; then cat '${comments}'; fi`,
      'exit 0',
      '',
    ].join('\n'),
    { mode: 0o755 },
  );
  const setGithub = (next: { down: boolean; comments: object[] }): void => {
    fs.rmSync(down, { force: true });
    if (next.down) fs.writeFileSync(down, '');
    fs.writeFileSync(
      comments,
      next.comments.reduce<string>(
        (acc, comment) => `${acc}${JSON.stringify(comment)}\n`,
        '',
      ),
    );
  };

  return {
    setGithub,
    setStonePassed,
    setPassageServed,
    setPassageTorn,
    setStonesUnlaid,
    setDreamGone,
    setCloneUnread,
    setPull,
    tree: { repo: REPO, branch: BRANCH },
    clones,
    bin,
    env: {
      PATH: `${bin}:${process.env.PATH}`,
      GIT_TERMINAL_PROMPT: '0',
      GIT_CONFIG_COUNT: '1',
      GIT_CONFIG_KEY_0: `url.file://${clones}/.insteadOf`,
      GIT_CONFIG_VALUE_0: 'https://github.com/',
    },
  };
};
