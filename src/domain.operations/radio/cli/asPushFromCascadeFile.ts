import { ConstraintError } from 'helpful-errors';

const TITLE_UNSET = 'what is owed';

/**
 * .what = the title, body, repo, and task of a cascade file
 * .why = `--from` sends a cascade as its file says it, so the file is the one source
 */
export const asPushFromCascadeFile = (input: {
  text: string;
  path: string;
}): { title: string; body: string; repo: string; task: string | null } => {
  const lines = input.text.split('\n');
  if (lines[0]?.trim() !== '---')
    throw new ConstraintError(
      `${input.path} is not a cascade file: it has no head`,
      { fix: 'a cascade starts with a `---` head of from, repo, task' },
    );
  const end = lines.findIndex((line, i) => i > 0 && line.trim() === '---');
  if (end < 0)
    throw new ConstraintError(`${input.path} has a head that never shuts`);

  const head: Record<string, string | null> = {};
  for (const line of lines.slice(1, end)) {
    const found = /^([a-z]+):\s*(.*?)\s*(\s#.*)?$/.exec(line);
    if (!found) continue;
    const value = found[2]!.trim();
    head[found[1]!] =
      value === '' || value === 'null' || value === '~' ? null : value;
  }

  const repo = head.repo ?? null;
  if (!repo)
    throw new ConstraintError(`${input.path} names no repo in its head`, {
      fix: 'add `repo: <org>/<repo>`, the one who owes the repair',
    });

  const task = head.task ?? null;
  if (task && /^dropped\b/i.test(task))
    throw new ConstraintError(`${input.path} is dropped; naught to send`);

  const body = lines.slice(end + 1);
  const at = body.findIndex((line) => /^# /.test(line));
  if (at < 0)
    throw new ConstraintError(
      `${input.path} has no title: a line that opens with \`# \``,
    );
  const title = body[at]!.replace(/^# /, '').trim();
  if (title === TITLE_UNSET)
    throw new ConstraintError(
      `${input.path} still has the title \`${TITLE_UNSET}\`: name what is owed`,
    );

  return {
    title,
    body: body
      .slice(at + 1)
      .join('\n')
      .trim(),
    repo,
    task,
  };
};

/**
 * .what = the text of the cascade file with `task:` set in its head
 */
export const asCascadeTextWithTask = (input: {
  text: string;
  task: string;
}): string => {
  const lines = input.text.split('\n');
  const end = lines.findIndex((line, i) => i > 0 && line.trim() === '---');
  const at = lines.findIndex(
    (line, i) => i > 0 && i < end && /^task:/.test(line),
  );
  const task = `task: ${input.task}`;
  if (at < 0)
    return [...lines.slice(0, end), task, ...lines.slice(end)].join('\n');
  return [...lines.slice(0, at), task, ...lines.slice(at + 1)].join('\n');
};
