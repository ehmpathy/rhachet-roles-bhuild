import { ConstraintError } from 'helpful-errors';

import { spawnSync } from 'node:child_process';
import {
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  writeFileSync,
} from 'node:fs';
import { join, relative } from 'node:path';
import { RADIO_QUEUE_EMPTY_LINE } from '../../radio/record/asRadioHeldOutput';
import { asWrappedLines, type ShipVerdict } from './asShipVerdictOutput';
import { getBhrainReaders } from './getBhrainReaders';
import { getPullApproval, type PullReview } from './getPullApproval';

export type ShipMechanism =
  | 'flagged?'
  | 'pull-approved?'
  | 'dispatched?'
  | 'fellable?';

/**
 * .what = run one command, and report its exit, stdout, and stderr
 * .note = stdout keeps its lead space, since a porcelain line of ` M path` owns it
 * .note = a spawn fault (absent binary, timeout) reads as a failed run with its own text
 * .note = the env is passed by name: a test runner hands its tests a copy of `process.env`, which a
 *         spawn with no `env` does not see, so a `GH_TOKEN` set by the caller never reached `gh`
 */
const run = (input: { cmd: string; args: string[]; cwd: string }) => {
  const result = spawnSync(input.cmd, input.args, {
    cwd: input.cwd,
    env: process.env,
    timeout: 60_000,
  });
  return {
    ok: result.status === 0,
    out: (result.stdout ?? '').toString().trimEnd(),
    err:
      (result.stderr ?? '').toString().trim() ||
      (result.error ? `${input.cmd}: ${result.error.message}` : ''),
  };
};

/**
 * .what = whether the radio queue of the repo has a task that waits
 * .note = the queue prints one whole line where it is empty; any other output names a task, and
 *         a task titled with the same word must never read as an empty queue
 */
const isRadioQueueNotEmpty = (input: { repo: string }): boolean => {
  const queue = run({
    cmd: 'rhx',
    args: ['radio.task.queue', 'get'],
    cwd: input.repo,
  });
  if (!queue.ok)
    throw new ConstraintError('the radio queue could not be read', {
      fix: 'run `rhx radio.task.queue get` and fix what it says, then run the judge again',
      detail: queue.err,
    });
  return !queue.out
    .split('\n')
    .some((line) => line.trim() === RADIO_QUEUE_EMPTY_LINE);
};

/**
 * .what = the pull of a branch: its number, body, head sha, and url
 * .note = sha and url are optional so a test seam may leave them out
 */
type PullRead = {
  number: number;
  body: string;
  headRefOid?: string;
  url?: string;
  state?: string;
};

/**
 * .what = whether the stderr of a failed `gh pr view` says the branch has no pull
 * .note = the text is captured from a real `gh` run, and clamped by a unit test
 */
export const asPullAbsentFromGhError = (input: { err: string }): boolean =>
  /no pull requests found/i.test(input.err);

const getPullOfBranch = (input: { repo: string }): PullRead => {
  const got = run({
    cmd: 'gh',
    args: ['pr', 'view', '--json', 'number,body,headRefOid,url,state'],
    cwd: input.repo,
  });
  if (!got.ok && asPullAbsentFromGhError({ err: got.err }))
    throw new ConstraintError('no pull found for this branch', {
      fix: 'push the branch and open its pull',
      detail: got.err,
    });
  // any other fault of `gh` (a stale login, a network fault) is no proof that no pull exists,
  // so it never sends the driver to open a second pull
  if (!got.ok)
    throw new ConstraintError('the pull of this branch could not be read', {
      fix: 'run `gh pr view`, fix what it says (a stale login: `gh auth login`), then run the judge again',
      detail: got.err,
    });
  // external boundary: the json of `gh` has no type here; the keys come from --json above
  const pull = JSON.parse(got.out) as PullRead;
  // a closed or merged pull of the same branch name is no pull to ship
  if (pull.state && pull.state !== 'OPEN')
    throw new ConstraintError(`the pull of this branch is ${pull.state}`, {
      fix: 'open a pull for the branch, or reopen this one',
    });
  return pull;
};

/**
 * .what = whether a login is a robot of the seaturtle family
 * .why = real robots end in `seaturtle`, with or without `[bot]`: `seaturtle[bot]`,
 *        `ehm-seaturtle` (a member), `ehm-a-seaturtle` (a contributor, no `[bot]` in its login)
 */
export const asLoginOfRobot = (input: { login: string }): boolean =>
  /seaturtle(\[bot\])?$/i.test(input.login);

/**
 * .what = how a call reads on a line of the pull: how sure, or one-way
 * .why = a reader who checks the calls must see which are shaky and which cannot be taken back
 */
export const asCallNote = (input: {
  head: { revoke?: unknown; confidence?: unknown; verdict?: unknown };
}): string | null => {
  if (input.head.revoke === 'one-way') return 'one-way';
  const sure = /(\d+)\s*%/.exec(String(input.head.confidence ?? ''))?.[1];
  return sure ? `${sure}%` : null;
};

/**
 * .what = the calls the pull must name: unsure disputes and unruled one-way calls
 */
const getCallsOwed = async (input: { route: string; repo: string }) => {
  const readers = getBhrainReaders({ repo: input.repo });
  const unsure = await readers.getAllDisputesUnsure({ route: input.route });
  // an id is `F` and digits; a dispute whose name has none is no call to name
  const owed: string[] = unsure.flatMap((dispute) => {
    const id = /F\d+/.exec(dispute.name)?.[0];
    return id ? [id] : [];
  });
  const dir = join(input.route, '.fulcrums');
  const files = existsSync(dir) ? readdirSync(dir) : [];
  for (const file of files) {
    const id = /case=(F\d+)/.exec(file)?.[1];
    if (!id) continue;
    const { head } = readers.asDocWithHead({
      text: readFileSync(join(dir, file), 'utf-8'),
    });
    if (head.revoke === 'one-way' && (head.verdict ?? null) === null)
      owed.push(id);
  }
  return owed.filter((id, i, all) => all.indexOf(id) === i);
};

/**
 * .what = the pull body with each owed call named under `## calls to check`
 * .why = a call already named, and the prose around it, stay as the driver wrote them;
 *        the section sits before a `## pushback footnote`, which the wish places last
 */
export const asPullBodyWithCalls = (input: {
  body: string;
  entries: string[];
  links: string[];
}): string => {
  // a body edited in the browser of github has CRLF line ends; read it as one dialect
  const body = input.body.replace(/\r\n/g, '\n');
  const sectionPattern =
    /^## calls to check[ \t]*\n([\s\S]*?)(?=^## |(?![\s\S]))/m;
  const kept = (sectionPattern.exec(body)?.[1] ?? '').trim();
  const rest = body.replace(sectionPattern, '').trimEnd();
  const section = [
    '## calls to check',
    '',
    ...(kept ? [kept, ''] : []),
    ...input.entries,
    '',
    ...input.links,
  ]
    .join('\n')
    .trimEnd();
  const footnote = /^## pushback footnote/m.exec(rest);
  if (!footnote) return `${rest}\n\n${section}\n`;
  const before = rest.slice(0, footnote.index).trimEnd();
  const after = rest.slice(footnote.index);
  return `${before}\n\n${section}\n\n${after}\n`;
};

const judgeFlagged = async (input: {
  route: string;
  repo: string;
  readPull?: (input: { repo: string }) => PullRead;
}): Promise<ShipVerdict> => {
  const owed = await getCallsOwed(input);
  if (!owed.length)
    return {
      passed: true,
      reason: 'no unsure or one-way call is owed',
      lines: [],
    };
  const pull = (input.readPull ?? getPullOfBranch)({ repo: input.repo });
  const section = pull.body.split(/^## calls to check\s*$/m)[1] ?? '';
  const named = section.split(/^## /m)[0]!;
  const absent = owed.filter((id) => !new RegExp(`\\b${id}\\b`).test(named));
  if (!absent.length)
    return {
      passed: true,
      reason: 'each owed call is named in the pull',
      lines: [],
    };
  // write the whole description to a file, with the section in place, and name the command
  // links point at the head sha, so they outlive a squash merge and a deleted branch
  const repoUrl = pull.url?.replace(/\/pull\/\d+.*$/, '') ?? '';
  const dir = join(input.route, '.fulcrums');
  const entries: string[] = [];
  const links: string[] = [];
  for (const id of absent) {
    const file = (existsSync(dir) ? readdirSync(dir) : []).find((name) =>
      name.includes(`case=${id}-`),
    );
    const title = file
      ? (
          readFileSync(join(dir, file), 'utf-8')
            .split('\n')
            .find((line) => /^# /.test(line)) ?? ''
        ).replace(/^# /, '')
      : id;
    const note = file
      ? asCallNote({
          head: getBhrainReaders({ repo: input.repo }).asDocWithHead({
            text: readFileSync(join(dir, file), 'utf-8'),
          }).head,
        })
      : null;
    entries.push(`- [${id}] ${note ? `${note} · ` : ''}${title}`);
    if (file && repoUrl && pull.headRefOid) {
      const rel = relative(input.repo, join(input.route, '.fulcrums', file));
      links.push(`[${id}]: ${repoUrl}/blob/${pull.headRefOid}/${rel}`);
    }
  }
  const text = asPullBodyWithCalls({ body: pull.body, entries, links });
  const out = join(input.route, '.route', '6.preship.description.md');
  mkdirSync(join(input.route, '.route'), { recursive: true });
  writeFileSync(out, text);
  const relOut = relative(input.repo, out);
  return {
    passed: false,
    reason: `the pull does not name: ${absent.join(', ')}`,
    lines: [
      '',
      ...asWrappedLines({
        text: 'the description is written with the section in place. it replaces the whole body, so run this judge again just before the set, then check each call and set it:',
        indent: '   ',
      }),
      `rhx git.pull.description.set --which ${pull.number} --mode apply --from ${relOut}`,
    ],
  };
};

const judgeApproved = async (input: {
  repo: string;
  readPull?: (input: { repo: string }) => PullRead;
}): Promise<ShipVerdict> => {
  const pull = (input.readPull ?? getPullOfBranch)({ repo: input.repo });
  const got = run({
    cmd: 'gh',
    args: ['pr', 'view', String(pull.number), '--json', 'reviews'],
    cwd: input.repo,
  });
  if (!got.ok)
    throw new ConstraintError('the reviews of the pull could not be read', {
      fix: 'run `gh pr view --json reviews`, fix what it says, then run the judge again',
      detail: got.err,
    });
  // external boundary: the json of `gh` has no type here; the keys come from --json above
  const raw = JSON.parse(got.out) as {
    reviews: {
      author: { login: string } | null;
      // a deleted account reads as a null author, and its review counts for none
      state: string;
      authorAssociation: string;
      submittedAt: string;
    }[];
  };
  const reviews: PullReview[] = [];
  for (const review of raw.reviews) {
    if (!review.author) continue;
    reviews.push({
      user: {
        login: review.author.login,
        type: review.author.login.includes('[bot]') ? 'Bot' : 'User',
      },
      status: review.state,
      author_association: review.authorAssociation,
      submitted_at: review.submittedAt,
    });
  }
  const approval = getPullApproval({
    reviews,
    robots: reviews
      .filter((review) => asLoginOfRobot({ login: review.user!.login }))
      .map((review) => review.user!.login),
  });
  if (approval.approved)
    return {
      passed: true,
      reason: `approved by ${approval.approvers.join(', ')}`,
      lines: [],
    };
  return {
    passed: false,
    reason: approval.changesBy.length
      ? `changes are requested by ${approval.changesBy.join(', ')}`
      : 'no approval that counts stands on the pull',
    // the fix names no one: who may approve is a choice of the repo, never of this judge
    lines: [
      '',
      approval.changesBy.length
        ? '   answer each change asked for, ask for a second look, then run this judge again'
        : '   ask for a review of the pull, then run this judge again',
    ],
  };
};

export type TaskRead = 'found' | 'absent' | 'fault';

/**
 * .what = reads a sent task of the form owner/repo#N from github
 * .why = a task in a private repo reads as 404 too, so `absent` means not found, or not visible;
 *        any other fault of github is its own result
 */
const readTaskViaGh = (input: { task: string; repo: string }): TaskRead => {
  const found = /^([^#\s]+)#(\d+)$/.exec(input.task);
  if (!found) return 'absent';
  const got = run({
    cmd: 'gh',
    args: ['issue', 'view', found[2]!, '-R', found[1]!, '--json', 'number'],
    cwd: input.repo,
  });
  if (got.ok) return 'found';
  return asTaskReadFromGhError({ err: got.err });
};

/**
 * .what = whether the stderr of a failed `gh issue view` says the task is not found
 * .why = a typo, or a private repo, reads as these texts; any other text is a fault of github
 * .note = the texts are captured from real `gh` runs, and clamped by a unit test
 */
export const asTaskReadFromGhError = (input: {
  err: string;
}): 'absent' | 'fault' =>
  /Could not resolve to an? (issue|Repository)|Could not find|\b404\b|not found/i.test(
    input.err,
  )
    ? 'absent'
    : 'fault';

const judgeDispatched = async (input: {
  route: string;
  repo: string;
  readTask?: (input: { task: string; repo: string }) => TaskRead;
  readQueue?: (input: { repo: string }) => boolean;
}): Promise<ShipVerdict> => {
  const readTask = input.readTask ?? readTaskViaGh;
  const getLogin = (): string =>
    run({ cmd: 'gh', args: ['api', 'user', '--jq', '.login'], cwd: input.repo })
      .out;
  const readers = getBhrainReaders({ repo: input.repo });
  const cascades = await readers.getAllCascades({ route: input.route });
  const problems: string[] = [];
  for (const cascade of cascades) {
    const task = String(cascade.task ?? '');
    if (cascade.task === null)
      problems.push(`${cascade.name}: task is null; not sent`);
    if (/^dropped\b/i.test(task) && !/^dropped\.\s*\S/i.test(task))
      problems.push(`${cascade.name}: dropped with no why`);
    // a drop is never sent, so it owes no repo
    if (!cascade.repo && !/^dropped\b/i.test(task))
      problems.push(`${cascade.name}: no repo in its head`);
    if (cascade.task !== null && !/^dropped\b/i.test(task)) {
      const read = readTask({ task, repo: input.repo });
      // a task in another repo than the cascade names is no send of this cascade
      if (
        cascade.repo &&
        !task.toLowerCase().startsWith(`${cascade.repo.toLowerCase()}#`)
      )
        problems.push(
          `${cascade.name}: ${task} is not a task of ${cascade.repo}, the repo its head names`,
        );
      if (read === 'absent')
        problems.push(
          `${cascade.name}: ${task} not found, or not visible to ${getLogin() || 'this login'}`,
        );
      if (read === 'fault')
        problems.push(
          `${cascade.name}: ${task} could not be read; github faulted, so run it again`,
        );
    }
  }
  problems.push(
    ...getProblemsOfAnswersAboutCascades({ route: input.route, readers }),
  );
  if ((input.readQueue ?? isRadioQueueNotEmpty)({ repo: input.repo }))
    problems.push(
      'a push waits in the radio queue; see it with: rhx radio.task.queue get',
    );
  if (!problems.length) {
    // each drop is listed with its why, so the driver sees what leaves unsent and for what cause
    const drops = cascades.flatMap((cascade) =>
      /^dropped\b/i.test(String(cascade.task ?? ''))
        ? [`${cascade.name}: ${String(cascade.task)}`]
        : [],
    );
    return {
      passed: true,
      reason: 'each cascade is sent or dropped with a why',
      lines: drops.length ? ['', ...drops] : [],
    };
  }
  const sendLines: string[] = [];
  for (const cascade of cascades)
    if (cascade.task === null && cascade.repo)
      sendLines.push(
        // the name is the file without its extension, and --from takes only the file
        `rhx radio.task.push --from ${join(input.route, '.cascades', `${cascade.name}.md`).replace(`${input.repo}/`, '')}`,
      );
  return {
    passed: false,
    // the reason counts the problems and the list names each, so none is printed twice
    reason: `${problems.length} ${problems.length === 1 ? 'problem' : 'problems'} with the cascades`,
    lines: [
      '',
      ...problems.flatMap((problem) => [`├─ ${problem}`]),
      ...(sendLines.length
        ? ['', '   send each, one per line:', ...sendLines]
        : []),
    ],
  };
};

/**
 * .what = the answers of a route that name a cascade file that is gone, and a CR that
 *         several disputes name where not all are overturned
 * .why = an answer that names a file must name a file that stands; a CR a driver cites for many
 *        disputes is owed only once all are overturned
 */
const getProblemsOfAnswersAboutCascades = (input: {
  route: string;
  readers: ReturnType<typeof getBhrainReaders>;
}): string[] => {
  const problems: string[] = [];
  const texts: { file: string; text: string }[] = [];
  const walk = (dir: string): void => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      if (entry.name === 'node_modules' || entry.name === '.cascades') continue;
      const path = join(dir, entry.name);
      if (entry.isDirectory()) {
        walk(path);
        continue;
      }
      if (
        entry.name.endsWith('.md') &&
        (path.includes('/.fulcrums/') || entry.name.includes('.taken'))
      )
        texts.push({ file: path, text: readFileSync(path, 'utf-8') });
    }
  };
  if (existsSync(input.route)) walk(input.route);

  const cited: Record<string, string[]> = {};
  for (const { file, text } of texts) {
    for (const ref of text.matchAll(
      /\.cascades\/(C[LR]\d+-[A-Za-z0-9._-]+\.md)/g,
    )) {
      const name = ref[1]!;
      if (!existsSync(join(input.route, '.cascades', name)))
        problems.push(`.cascades/${name} is gone, and an answer names it`);
      if (file.includes('/.fulcrums/') && name.startsWith('CR'))
        cited[name] = [...(cited[name] ?? []), file];
    }
  }
  for (const [name, files] of Object.entries(cited)) {
    const unique = files.filter((f, i, all) => all.indexOf(f) === i);
    if (unique.length < 2) continue;
    // only a CR that is dropped waits on its disputes; a CR that is sent has its own task
    const cascadeFile = join(input.route, '.cascades', name);
    const cascadeHead = existsSync(cascadeFile)
      ? input.readers.asDocWithHead({
          text: readFileSync(cascadeFile, 'utf-8'),
        }).head
      : null;
    if (!/^dropped\b/i.test(String(cascadeHead?.task ?? ''))) continue;
    const notOverturned = unique.filter((file) => {
      const { head } = input.readers.asDocWithHead({
        text: readFileSync(file, 'utf-8'),
      });
      return head.verdict !== 'overturned';
    });
    if (notOverturned.length)
      problems.push(
        `${name} is named by ${unique.length} disputes; not all are overturned`,
      );
  }
  return problems.filter((p, i, all) => all.indexOf(p) === i);
};

const judgeFellable = (input: {
  route: string;
  repo: string;
  readQueue?: (input: { repo: string }) => boolean;
}): ShipVerdict => {
  const status = run({
    cmd: 'git',
    args: ['status', '--porcelain'],
    cwd: input.repo,
  });
  // a git fault is no clean tree; fail closed and name the fix
  if (!status.ok)
    throw new ConstraintError('git status could not be read', {
      fix: 'run this judge inside the git worktree of the route',
      detail: status.err,
    });
  // only the own `.route/` of this route is passed over; any other dirt counts
  const routeOwn = `${input.route.replace(`${input.repo}/`, '')}/.route/`;
  const dirty = status.out
    .split('\n')
    .filter(Boolean)
    .filter((line) => !line.slice(3).startsWith(routeOwn));
  const branch = run({
    cmd: 'git',
    // reads a branch with no commit yet, and faults on a detached head
    args: ['symbolic-ref', '--short', 'HEAD'],
    cwd: input.repo,
  });
  if (!branch.ok)
    throw new ConstraintError('the branch of this tree could not be read', {
      fix: 'check out the branch of the route, then run this judge again',
      detail: branch.err,
    });
  // a branch cut from main tracks main, and a push by ref never moves that; so the tree is pushed
  // where the branch's own name sits on its remote, and not where its upstream points
  const remote =
    run({
      cmd: 'git',
      args: ['config', '--get', `branch.${branch.out}.remote`],
      cwd: input.repo,
    }).out || 'origin';
  const unpushed = run({
    cmd: 'git',
    args: ['log', `refs/remotes/${remote}/${branch.out}..HEAD`, '--oneline'],
    cwd: input.repo,
  });
  // only a branch absent from its remote reads as "never pushed"; any other fault fails closed
  if (!unpushed.ok && !/unknown revision|no such branch/i.test(unpushed.err))
    throw new ConstraintError('git log could not be read', {
      fix: 'run this judge inside the git worktree of the route',
      detail: unpushed.err,
    });
  const problems = [
    ...(dirty.length ? [`${dirty.length} path(s) uncommitted`] : []),
    ...(unpushed.ok && unpushed.out ? ['a commit is unpushed'] : []),
    ...(!unpushed.ok ? [`the branch is not on ${remote} yet; push it`] : []),
    ...((input.readQueue ?? isRadioQueueNotEmpty)({ repo: input.repo })
      ? ['a task waits in the radio queue']
      : []),
  ];
  if (!problems.length)
    return {
      passed: true,
      reason: 'the tree is committed and pushed',
      lines: [],
    };
  return {
    passed: false,
    reason: problems.join('; '),
    lines: [
      '',
      ...dirty.slice(0, 10).flatMap((line) => [`   ├─ ${line.trim()}`]),
      '',
      '   commit what is owed and push the branch, then run this judge again',
    ],
  };
};

export const getShipVerdict = async (input: {
  mechanism: ShipMechanism;
  route: string;
  repo: string;
  readTask?: (input: { task: string; repo: string }) => TaskRead;
  readPull?: (input: { repo: string }) => PullRead;
  readQueue?: (input: { repo: string }) => boolean;
}): Promise<ShipVerdict> => {
  if (input.mechanism === 'flagged?') return judgeFlagged(input);
  if (input.mechanism === 'pull-approved?') return judgeApproved(input);
  if (input.mechanism === 'dispatched?') return judgeDispatched(input);
  if (input.mechanism === 'fellable?') return judgeFellable(input);
  throw new ConstraintError('no judge of that mechanism', {
    mechanism: input.mechanism,
  });
};
