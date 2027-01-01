import { execSync } from 'child_process';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';

/**
 * .what = a stand-in for the one outside call a temp repo cannot make: `gh`
 * .why = a temp repo has no github, so a live judge could only refuse. the stand-in answers from
 *        a fact file the test writes, so a test flips one fact between two calls and walks a
 *        judge from refused to passed with the judge itself unchanged
 * .note = the radio queue is real: the consumer links the dispatcher, and its queue is empty
 */
export const genShipStandIns = (input: {
  repoDir: string;
}): {
  standInDir: string;
  setPull: (pull: { body: string }) => void;
  setReviews: (
    reviews: { login: string; verdict: string; association: string }[],
  ) => void;
  setPullAbsent: () => void;
  setPullFault: () => void;
  setRemote: () => void;
} => {
  const standInDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ship-standins-'));
  const factsDir = path.join(standInDir, 'facts');
  fs.mkdirSync(factsDir);

  // the stand-in for `gh`: a pull, its reviews, a task, a login
  const gh = [
    '#!/usr/bin/env bash',
    `FACTS="${factsDir}"`,
    'case "$*" in',
    '  "pr view"*) [ -f "$FACTS/pull.fault" ] && { echo "HTTP 401: Bad credentials (https://api.github.com/graphql)" >&2; exit 1; } ;;&',
    '  "pr view"*) [ -f "$FACTS/pull.absent" ] && { echo \'no pull requests found for branch "feat-sample"\' >&2; exit 1; } ;;&',
    '  *"--json reviews"*) cat "$FACTS/reviews.json" ;;',
    '  "pr view"*) cat "$FACTS/pull.json" ;;',
    '  "issue view"*) echo \'{"number":1}\' ;;',
    '  "api user"*) echo "bert" ;;',
    '  *) echo "stand-in gh: no answer for: $*" >&2; exit 1 ;;',
    'esac',
    '',
  ].join('\n');
  fs.writeFileSync(path.join(standInDir, 'gh'), gh, { mode: 0o755 });

  // a pull stands again after an absent or faulted read: the fact files are cleared
  const setPull = (pull: { body: string }): void => {
    fs.rmSync(path.join(factsDir, 'pull.absent'), { force: true });
    fs.rmSync(path.join(factsDir, 'pull.fault'), { force: true });
    fs.writeFileSync(
      path.join(factsDir, 'pull.json'),
      JSON.stringify({
        number: 891,
        body: pull.body,
        headRefOid: 'abc123',
        url: 'https://github.com/sandpine/svc-lessons/pull/891',
        state: 'OPEN',
      }),
    );
  };
  const setReviews = (
    reviews: { login: string; verdict: string; association: string }[],
  ): void =>
    fs.writeFileSync(
      path.join(factsDir, 'reviews.json'),
      JSON.stringify({
        reviews: reviews.flatMap((review) => [
          {
            author: { login: review.login },
            state: review.verdict,
            authorAssociation: review.association,
            submittedAt: '2026-01-01',
          },
        ]),
      }),
    );

  // a branch with no pull: `gh pr view` says so on stderr, as the real one does
  const setPullAbsent = (): void =>
    fs.writeFileSync(path.join(factsDir, 'pull.absent'), '');

  // a read of the pull that faults for a cause other than an absent pull: a stale login
  const setPullFault = (): void =>
    fs.writeFileSync(path.join(factsDir, 'pull.fault'), '');

  // a local bare remote, so a push is real
  const setRemote = (): void => {
    const remoteDir = path.join(standInDir, 'remote.git');
    execSync(`git init -q --bare "${remoteDir}"`, { stdio: 'pipe' });
    execSync(`git remote add origin "${remoteDir}"`, {
      cwd: input.repoDir,
      stdio: 'pipe',
    });
    execSync('git push -q -u origin HEAD', {
      cwd: input.repoDir,
      stdio: 'pipe',
    });
  };

  setPull({ body: 'a pull of the sample route' });
  setReviews([]);
  return {
    standInDir,
    setPull,
    setReviews,
    setPullAbsent,
    setPullFault,
    setRemote,
  };
};
