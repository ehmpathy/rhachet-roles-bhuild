import { execFile } from 'child_process';
import { promises as fs } from 'fs';
import { ConstraintError, MalfunctionError } from 'helpful-errors';
import { join } from 'path';
import { z } from 'zod';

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

const schemaOfRegistry = z
  .object({ sshAlias: z.string().optional(), name: z.string().optional() })
  .passthrough();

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
 * .note = a push that can not reach a grove names the other road too: a grove that takes no ssh
 *         (a laptop) is reached by its own pull. a pull fault never says so; it is that road
 */
const asFaultHeadline = (input: {
  grove: string;
  exitCode: number;
  stderrTail: string | null;
  isTimedOut: boolean;
  via: 'push' | 'pull';
}): string => {
  const cureOfPull =
    input.via === 'push'
      ? '; a grove that takes no ssh is reached by its own pull instead'
      : '';
  const cure = `is ${input.grove} on the tailnet? tailscale ping ${input.grove}${cureOfPull}`;
  if (input.isTimedOut) return `ssh to ${input.grove} timed out; ${cure}`;
  if (input.stderrTail === null) return 'the grove connection gave no answer';
  if (input.exitCode === 255) return `${input.stderrTail}; ${cure}`;
  return `the grove answered exit ${input.exitCode}: ${input.stderrTail}`;
};

/**
 * .what = the ssh alias a grove is reached by, from the grove registry
 * .why = the registry is the supervisor's; a wake writes the alias, and `git.grove.send` reads it
 *        the same way, so the phone reaches a grove by the one path a human already uses
 */
const getOneSshAlias = async (input: {
  forestDir: string;
  grove: string;
}): Promise<string> => {
  const path = join(input.forestDir, 'groves', `${input.grove}.json`);
  const text = await fs
    .readFile(path, 'utf8')
    .catch((error: NodeJS.ErrnoException) => {
      if (error.code === 'ENOENT') return null;
      throw error;
    });
  if (text === null)
    throw new ConstraintError(`grove ${input.grove} is not registered`, {
      path,
      hint: 'see the known groves: rhx git.grove.list',
    });
  const parsed = schemaOfRegistry.safeParse(
    ((): unknown => {
      try {
        return JSON.parse(text);
      } catch (error) {
        if (error instanceof SyntaxError) return null;
        throw error;
      }
    })(),
  );
  if (!parsed.success)
    throw new MalfunctionError('grove registry file is not json', { path });
  return parsed.data.sshAlias ?? parsed.data.name ?? input.grove;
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
 * .what = the remote command of a pull: ack the uuids taken last pull, mark this grove a puller,
 *         then print each entry spooled for this tree as `<uuid>\t<json>`, and a last json line
 * .why = plain shell, no node: the pull needs no package on the grove, only its spool on disk.
 *        acks ride stdin, one uuid per line; a line not of uuid shape is skipped, never run
 * .note = each entry is one line of json, as `daoPhoneSpool.gen` writes it; `tr` drops a stray
 *         newline so a torn entry still sits on one line, where the reader names it unreadable
 * .note = the marker is touched twice: before the acks, so a grove that pulls is known even if a
 *         later step fails. the grove marker proves the route, and it is shared by every tree of
 *         the puller
 * .note = the TREE marker, `tree=<t>/.puller`, is touched before each entry is read and once
 *         after the loop, so it is never older than an entry this tree's pull has read. that is how
 *         a withdraw tells a pulled entry from an unread one, and a pull of another tree can not
 *         make it lie. an entry that landed mid-pull reads as pulled: the safe direction, since the
 *         next pull takes it
 */
const asPullCommand = (input: { puller: string; tree: string }): string =>
  [
    'spool="${PHONE_SPOOL_DIR:-$HOME/.rhachet/storage/repo=bhuild/role=dispatcher/phone.spool}"',
    `peer="$spool/grove=${input.puller}"`,
    `dir="$peer/tree=${input.tree}"`,
    'mkdir -p "$dir" || exit 1',
    'touch "$peer/.puller" || exit 1',
    'while IFS= read -r uuid; do',
    `  case "$uuid" in ''|*[!A-Za-z0-9-]*) continue ;; esac`,
    '  rm -f "$dir/$uuid.json"',
    'done',
    'for file in "$dir"/*.json; do',
    '  [ -e "$file" ] || continue',
    '  touch "$dir/.puller" || exit 1',
    `  printf '%s\\t%s\\n' "$(basename "$file" .json)" "$(tr -d '\\n' < "$file")"`,
    'done',
    'touch "$dir/.puller" || exit 1',
    `echo '{"outcome":"PULLED"}'`,
  ].join('\n');

/**
 * .what = the ssh options of every grove call: one shared connection per grove, kept a minute
 * .why = a pull runs every tick of every tree's daemon, and a send may burst; a shared connection
 *        makes each call after the first a few ms, with no new handshake
 * .note = the socket sits in ~/.ssh, not the phone's dir: a unix socket path caps at ~104 bytes,
 *         and the phone's storage path plus `%r@%h:%p` can pass it (F08)
 * .note = BatchMode and a ConnectTimeout, as every supervisor ssh sets them: a prompt can never
 *         hang the call, and a grove that is down fails in 10s, so the next grove in a pull tick
 *         waits 10s, not the whole call timeout (C5)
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
 * .what = pulls the texts a grove spooled for one tree of the puller, and acks the last pull's
 * .why = a laptop takes no inbound port; it reaches out to each grove it knows, and the grove
 *        answers with what waits for it
 */
const pull = async (
  input: { grove: string; puller: string; tree: string; acks: string[] },
  context: { sshBin: string; forestDir: string },
): Promise<{ lines: { uuid: string; json: string }[] }> => {
  // a name that could break the remote command is refused before any ssh
  if (!PATTERN_TREE.test(input.tree) || !PATTERN_TREE.test(input.puller))
    throw new ConstraintError('pull names are not plain names', {
      tree: input.tree,
      puller: input.puller,
    });
  const alias = await getOneSshAlias({
    forestDir: context.forestDir,
    grove: input.grove,
  });
  const raw = await runSsh(
    {
      grove: input.grove,
      args: [
        ...SSH_ARGS_SHARED,
        alias,
        asPullCommand({ puller: input.puller, tree: input.tree }),
      ],
      stdin: input.acks.length > 0 ? `${input.acks.join('\n')}\n` : '',
      timeoutMs: 30_000,
    },
    context,
  );

  // the last line must say PULLED; else the pull faulted, named with its stderr
  const lines = raw.stdout.split('\n').filter((line) => line.length > 0);
  const lineLast = lines.pop() ?? '';
  if (raw.exitCode !== 0 || lineLast !== '{"outcome":"PULLED"}')
    throw new MalfunctionError(
      asFaultHeadline({
        grove: input.grove,
        exitCode: raw.exitCode,
        stderrTail: asStderrTail({ stderr: raw.stderr }),
        isTimedOut: raw.isTimedOut,
        via: 'pull',
      }),
      {
        grove: input.grove,
        tree: input.tree,
        verb: 'pull',
        exitCode: raw.exitCode,
        stderr: raw.stderr.slice(0, 2000),
      },
    );
  return {
    lines: lines.flatMap((line) => {
      const tab = line.indexOf('\t');
      if (tab < 1) return [];
      return [{ uuid: line.slice(0, tab), json: line.slice(tab + 1) }];
    }),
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
    pull: (one: {
      grove: string;
      puller: string;
      tree: string;
      acks: string[];
    }) => pull(one, context),
  };
};
