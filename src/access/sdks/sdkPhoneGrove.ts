import { execFile, spawn } from 'child_process';
import { promises as fs } from 'fs';
import { ConstraintError, MalfunctionError } from 'helpful-errors';
import { join } from 'path';
import { createInterface } from 'readline';
import { z } from 'zod';

import { sdkGroveList } from './sdkGroveList';

/**
 * .what = the inbox verbs a peer grove's phone answers over the grove connection
 * .note = put = write a text or a group into a seat's inbox; del = withdraw a text there;
 *         set = mirror a settle onto the sender's `out` copy, for a sender on that grove
 */
export type PhoneGroveVerb = 'put' | 'del' | 'set';

/**
 * .what = the name a tree may carry, the same shape an address checks
 * .why = the tree name rides into a remote shell command; a name of this shape holds no quote,
 *        space, or shell char, so it can not break out of the command it sits in
 */
const PATTERN_TREE = /^[A-Za-z0-9][A-Za-z0-9._-]*$/;

/**
 * .what = the remote command that finds a tree on the peer grove and runs its phone inbox there
 * .why = the peer grove's own phone writes into its own disk, with its own installed package, in
 *        the tree's own dir, so a record lands as that grove's phone would write it. the payload
 *        rides stdin, never the command, so its words are never parsed by a shell
 * .note = the tree is looked up where the crew verbs put trees on that grove, as
 *         `getOnePhoneTreeDir` does here; a tree two dirs answer to is refused, never guessed
 */
const asRemoteCommand = (input: {
  tree: string;
  verb: PhoneGroveVerb;
}): string =>
  [
    'root="${PHONE_GIT_ROOT:-${CREWWORK_GIT_ROOT:-$HOME/git}}"',
    'found=""',
    'count=0',
    `for dir in "$root"/*/_worktrees/${input.tree} "$root"/*/${input.tree}; do`,
    '  if [ -e "$dir/.git" ]; then found="$dir"; count=$((count + 1)); fi',
    'done',
    `if [ "$count" -eq 0 ]; then echo '{"outcome":"NO_TREE"}'; exit 0; fi`,
    `if [ "$count" -gt 1 ]; then echo '{"outcome":"TWO_TREES"}'; exit 0; fi`,
    'cd "$found" || exit 1',
    // a tree whose package has no phone inbox answers so, with the version it has, rather than fault
    `if ! node -e "require.resolve('rhachet-roles-bhuild/cli')" >/dev/null 2>&1; then`,
    `  version="$(node -p "require('rhachet-roles-bhuild/package.json').version" 2>/dev/null || echo absent)"`,
    `  printf '{"outcome":"NO_INBOX","version":"%s"}\\n' "$version"`,
    '  exit 0',
    'fi',
    `exec node -e "import('rhachet-roles-bhuild/cli').then(m => m.cli.phoneInbox())" -- ${input.verb}`,
  ].join('\n');

/**
 * .what = the one line of a fault a sender's reason may keep: the last line the far side wrote
 * .why = ssh and the far node write their cause to stderr; the headline alone hid it, so a sender
 *        could not tell a dead link from a far error (text 37996409)
 */
const asStderrTail = (input: { stderr: string }): string | null => {
  const lineLast = input.stderr
    .split('\n')
    .filter((line) => line.trim().length > 0)
    .pop();
  return lineLast ? lineLast.trim().slice(0, 300) : null;
};

/**
 * .what = the headline of a grove connection fault: its cause, and the cure where ssh itself failed
 * .note = ssh exits 255 on its own failure (connect, auth, route); any other code is the far side's
 * .note = a push that can not reach a grove names the other road too: a laptop that takes no ssh
 *         reaches a grove by its own exchange. a tether fault never says so; it is that road
 */
const asFaultHeadline = (input: {
  grove: string;
  exitCode: number;
  stderrTail: string | null;
  isTimedOut: boolean;
  via: 'push' | 'tether';
}): string => {
  const cureOfTether =
    input.via === 'push'
      ? '; a laptop that takes no ssh reaches this grove by its own exchange instead'
      : '';
  const cure = `is ${input.grove} on the tailnet? tailscale ping ${input.grove}${cureOfTether}`;
  if (input.isTimedOut) return `ssh to ${input.grove} timed out; ${cure}`;
  if (input.stderrTail === null) return 'the grove connection gave no answer';
  if (input.exitCode === 255) return `${input.stderrTail}; ${cure}`;
  return `the grove answered exit ${input.exitCode}: ${input.stderrTail}`;
};

/**
 * .what = the ssh alias a grove is reached by, from the forest
 * .why = the forest is the supervisor's (i013); a wake writes the alias, `git.grove.list --json`
 *        reads it, and `git.grove.send` reaches a grove by it, so the phone reaches a grove by the
 *        one path a human already uses
 */
const getOneSshAlias = async (input: {
  forestDir: string;
  grove: string;
}): Promise<string> => {
  const found = await sdkGroveList.getOne(input);
  if (!found)
    throw new ConstraintError(`grove ${input.grove} is not registered`, {
      forestDir: input.forestDir,
      hint: 'see the known groves: rhx git.grove.list',
    });
  if (!found.readable)
    throw new MalfunctionError('grove registry file is not json', {
      forestDir: input.forestDir,
      grove: input.grove,
      hint: 'rhx git.grove.list names its fix',
    });
  return found.sshAlias ?? found.name;
};

/**
 * .what = runs one inbox verb on a peer grove, and returns its json answer
 * .why = the one path a text crosses groves: no daemon on the sender's side, a write through the
 *        grove connection into the receiver's inbox, where the receiver tree's daemon takes over
 */
const call = async (
  input: {
    grove: string;
    tree: string;
    verb: PhoneGroveVerb;
    payload: object;
  },
  context: { sshBin: string; forestDir: string },
): Promise<Record<string, unknown>> => {
  // a tree name that could break the remote command is refused before any ssh
  if (!PATTERN_TREE.test(input.tree))
    throw new ConstraintError('tree name is not a plain name', {
      tree: input.tree,
    });
  const alias = await getOneSshAlias({
    forestDir: context.forestDir,
    grove: input.grove,
  });
  const command = asRemoteCommand({ tree: input.tree, verb: input.verb });
  const raw = await runSsh(
    {
      grove: input.grove,
      args: [...SSH_ARGS_SHARED, alias, command],
      stdin: JSON.stringify(input.payload),
      timeoutMs: 120_000,
    },
    context,
  );

  // the answer is the last line of stdout, as json; aught else is a fault named with its stderr
  const lineLast = raw.stdout.trim().split('\n').pop() ?? '';
  const answer = ((): unknown => {
    try {
      return JSON.parse(lineLast);
    } catch (error) {
      if (error instanceof SyntaxError) return null;
      throw error;
    }
  })();
  const parsed = schemaOfAnswer.safeParse(answer);
  if (raw.exitCode !== 0 || !parsed.success)
    throw new MalfunctionError(
      asFaultHeadline({
        grove: input.grove,
        exitCode: raw.exitCode,
        stderrTail: asStderrTail({ stderr: raw.stderr }),
        isTimedOut: raw.isTimedOut,
        via: 'push',
      }),
      {
        grove: input.grove,
        tree: input.tree,
        verb: input.verb,
        exitCode: raw.exitCode,
        stderr: raw.stderr.slice(0, 2000),
        spawned: true,
      },
    );

  // a tree with no phone inbox is a refusal the caller can fix, never a fault
  const noInbox = schemaOfNoInbox.safeParse(parsed.data);
  if (noInbox.success)
    throw new ConstraintError(
      `${input.tree} on ${input.grove} has no phone inbox (rhachet-roles-bhuild ${noInbox.data.version}); upgrade it there: rhx set.package.upgrade rhachet-roles-bhuild`,
      { grove: input.grove, tree: input.tree, verb: input.verb },
    );
  return parsed.data;
};

/**
 * .what = runs ssh once, and returns its exit, its two streams, and whether it timed out
 * .note = a spawn fault (no ssh bin) is a malfunction at once: naught reached the grove
 */
const runSsh = (
  input: { grove: string; args: string[]; stdin: string; timeoutMs: number },
  context: { sshBin: string },
): Promise<{
  exitCode: number;
  stdout: string;
  stderr: string;
  isTimedOut: boolean;
}> =>
  new Promise((done, fail) => {
    const child = execFile(
      context.sshBin,
      input.args,
      {
        timeout: input.timeoutMs,
        maxBuffer: 4 * 1024 * 1024,
        env: process.env,
      },
      (error, stdout, stderr) => {
        // a spawn fault carries a string code: no ssh ran, so naught reached the grove
        if (error && typeof error.code === 'string')
          return fail(
            new MalfunctionError('could not run ssh to the grove', {
              grove: input.grove,
              code: error.code,
              spawned: false,
            }),
          );
        const exitCode =
          error === null ? 0 : typeof error.code === 'number' ? error.code : 1;
        const isTimedOut = error !== null && error.killed === true;
        return done({ exitCode, stdout, stderr, isTimedOut });
      },
    );
    child.stdin?.end(input.stdin);
  });

/**
 * .what = the ssh options of every grove call: one shared connection per grove, kept a minute
 * .why = a send may burst; a shared connection makes each call after the first a few ms, with no
 *        new handshake
 * .note = the socket sits in ~/.ssh, not the phone's dir: a unix socket path caps at ~104 bytes,
 *         and the phone's storage path plus `%r@%h:%p` can pass it (F08)
 * .note = BatchMode and a ConnectTimeout, as every supervisor ssh sets them: a prompt can never
 *         hang the call, and a grove that is down fails in 10s, not the whole call timeout (C5)
 */
const SSH_ARGS_SHARED = [
  '-o',
  'BatchMode=yes',
  '-o',
  'ConnectTimeout=10',
  '-o',
  'ControlMaster=auto',
  '-o',
  'ControlPath=~/.ssh/cm-phone-%r@%h:%p',
  '-o',
  'ControlPersist=60s',
];

/**
 * .what = the grove reader's source, shipped down each tether so a grove needs node alone (F21)
 * .note = the path is the same under src and dist: the build carries skills' `.mjs` beside the code
 */
const PATH_READER = join(
  __dirname,
  '..',
  '..',
  'domain.roles',
  'dispatcher',
  'skills',
  'work',
  'phone.spool.read.mjs',
);

/**
 * .what = the ssh options of a tether: its own connection, never the shared one, kept alive
 * .why = a tether lives for hours; on the shared socket its life would pin the master, and a
 *        dead master would cut every call at once. ServerAlive ends a tether whose route died
 *        within 45s, so the redial starts then, not at the next tcp timeout (i009)
 */
const SSH_ARGS_TETHER = [
  '-o',
  'BatchMode=yes',
  '-o',
  'ConnectTimeout=10',
  '-o',
  'ControlMaster=no',
  '-o',
  'ControlPath=none',
  '-o',
  'ServerAliveInterval=15',
  '-o',
  'ServerAliveCountMax=3',
];

/**
 * .what = the remote command of a tether: run the reader this laptop shipped, on the grove's spool
 * .note = the source rides as base64 in single quotes, so no byte of it can break the shell. `_`
 *         fills argv[1], since `node -e` puts the first extra arg there, and the reader reads from
 *         argv[2] as it does when run as a file
 */
const asTetherCommand = (input: {
  source: string;
  laptop: string;
  heartbeatMs: number;
  scanMs: number;
}): string =>
  [
    'spool="${PHONE_SPOOL_DIR:-$HOME/.rhachet/storage/repo=bhuild/role=dispatcher/phone.spool}"',
    `exec node --input-type=module -e "$(printf %s '${Buffer.from(input.source).toString('base64')}' | base64 -d)" _ "$spool" ${input.laptop} ${input.heartbeatMs} ${input.scanMs}`,
  ].join('\n');

/**
 * .what = one line down a tether, parsed; a line of no known shape is dropped by the caller
 */
export type PhoneTetherLine =
  | { kind: 'heartbeat' }
  | { kind: 'caught-up' }
  | { kind: 'entry'; tree: string; uuid: string; json: string };

/**
 * .what = parses one line the grove reader wrote; null for a line of no known shape
 */
const asTetherLine = (input: { line: string }): PhoneTetherLine | null => {
  const [verb, tree, uuid, ...rest] = input.line.split('\t');
  if (verb === 'heartbeat') return { kind: 'heartbeat' };
  if (verb === 'caught-up') return { kind: 'caught-up' };
  if (verb !== 'entry' || !tree || !uuid || rest.length === 0) return null;
  return { kind: 'entry', tree, uuid, json: rest.join('\t') };
};

/**
 * .what = an open tether: send an ack up, close it, and learn how it ended
 */
export type PhoneTether = {
  ack: (input: {
    tree: string;
    uuid: string;
    answer: 'kept' | 'refused';
    reason: string | null;
  }) => void;
  close: () => void;
  exited: Promise<{ exitCode: number | null; headline: string }>;
};

/**
 * .what = opens one long-lived ssh to a grove, which runs the grove reader on this laptop's spool
 * .why = a laptop takes no inbound port; the tether is the one road a grove's text takes to it.
 *        each entry spooled for this laptop comes down the moment it lands, and each answer goes up
 * .note = exited never rejects: a spawn fault, an ssh fault, and a reader exit each settle it
 *         with a headline the caller logs, so the caller's redial loop has one path
 */
const tether = async (
  input: {
    grove: string;
    laptop: string;
    heartbeatMs: number;
    scanMs: number;
    onLine: (line: PhoneTetherLine) => void;
  },
  context: { sshBin: string; forestDir: string },
): Promise<PhoneTether> => {
  // a name that could break the remote command is refused before any ssh
  if (!PATTERN_TREE.test(input.laptop))
    throw new ConstraintError('tether laptop name is not a plain name', {
      laptop: input.laptop,
    });
  const alias = await getOneSshAlias({
    forestDir: context.forestDir,
    grove: input.grove,
  });
  const source = await fs.readFile(PATH_READER, 'utf8');
  const child = spawn(
    context.sshBin,
    [
      ...SSH_ARGS_TETHER,
      alias,
      asTetherCommand({
        source,
        laptop: input.laptop,
        heartbeatMs: input.heartbeatMs,
        scanMs: input.scanMs,
      }),
    ],
    { stdio: ['pipe', 'pipe', 'pipe'], env: process.env },
  );

  // each line down becomes a call; stderr keeps only its tail, for the exit headline
  createInterface({ input: child.stdout }).on('line', (line) => {
    const parsed = asTetherLine({ line });
    if (parsed) input.onLine(parsed);
  });
  const stderrChunks: string[] = [];
  child.stderr.on('data', (chunk: Buffer) => {
    stderrChunks.push(chunk.toString('utf8'));
    if (stderrChunks.length > 20) stderrChunks.shift();
  });

  // a write after the reader left is dropped, never thrown: the exit says why
  child.stdin.on('error', () => undefined);
  const exited = new Promise<{ exitCode: number | null; headline: string }>(
    (done) => {
      child.on('error', (error: NodeJS.ErrnoException) =>
        done({
          exitCode: null,
          headline: `could not run ssh to ${input.grove}: ${error.code ?? error.message}`,
        }),
      );
      child.on('close', (code) =>
        done({
          exitCode: code,
          headline: asFaultHeadline({
            grove: input.grove,
            exitCode: code ?? 1,
            stderrTail: asStderrTail({ stderr: stderrChunks.join('') }),
            isTimedOut: false,
            via: 'tether',
          }),
        }),
      );
    },
  );
  return {
    ack: (one) => {
      const fields = ['ack', one.tree, one.uuid, one.answer];
      if (one.answer === 'refused')
        fields.push((one.reason ?? 'refused').replace(/[\t\n\r]+/g, ' '));
      if (child.stdin.writable) child.stdin.write(`${fields.join('\t')}\n`);
    },
    close: () => {
      child.stdin.end();
      child.kill('SIGTERM');
    },
    exited,
  };
};

/**
 * .what = an answer is one json object; each caller parses the shape its verb returns
 */
const schemaOfAnswer = z.record(z.string(), z.unknown());

/**
 * .what = the answer of a tree whose installed package has no phone inbox
 */
const schemaOfNoInbox = z.object({
  outcome: z.literal('NO_INBOX'),
  version: z.string(),
});

/**
 * .what = the grove connection sdk, bound to one ssh bin and one grove registry
 * .why = the ssh bin is a dependency: by default `ssh`; an acceptance journey binds a stand-in
 *        that runs the remote command on a second tree root, so a cross-grove text runs end to
 *        end with no second machine
 */
export const genSdkPhoneGrove = (input: {
  sshBin: string | null;
  forestDir: string;
}) => {
  const context = { sshBin: input.sshBin ?? 'ssh', forestDir: input.forestDir };
  return {
    call: (one: {
      grove: string;
      tree: string;
      verb: PhoneGroveVerb;
      payload: object;
    }) => call(one, context),
    tether: (one: {
      grove: string;
      laptop: string;
      heartbeatMs: number;
      scanMs: number;
      onLine: (line: PhoneTetherLine) => void;
    }) => tether(one, context),
  };
};
