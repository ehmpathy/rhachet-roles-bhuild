import fs from 'fs';
import { ConstraintError } from 'helpful-errors';
import path from 'path';

/**
 * .what = one hook claude runs: the event it fires on, its command, and the role that owns it
 */
export type ClaudeHookFound = {
  event: string;
  command: string;
  author: string | null;
};

/**
 * .what = the settings command that hands one event to rhachet's hook dispatcher
 * .why = `bash <bin> <manifest> <event>`: the manifest beside the settings lists the real hooks
 */
const DISPATCHER_COMMAND = /hooks\.dispatch\.sh \S*hooks\.dispatch\.manifest \w+$/;

/**
 * .what = the hooks a dispatch manifest lists for one event
 * .why = a line that opens with `#` is a label; each other line is one hook, its fields split by \x1f
 */
const getAllHooksOfManifest = (input: {
  manifestPath: string;
  event: string;
}): ClaudeHookFound[] => {
  // refuse an absent manifest, since the settings name it: claude would run no hook at all
  if (!fs.existsSync(input.manifestPath))
    throw new ConstraintError('hooks.dispatch.manifest absent', {
      where: input.manifestPath,
      hint: 'run `npx rhx init --hooks`, which writes it beside the settings',
    });

  // refuse a manifest version whose field order is not known here
  const lines = fs.readFileSync(input.manifestPath, 'utf8').split('\n');
  if (!lines[0]?.startsWith('# rhachet hooks.dispatch manifest v1 '))
    throw new ConstraintError('hooks.dispatch.manifest is not v1', {
      where: input.manifestPath,
      head: lines[0] ?? null,
      hint: 'read the field order of the new version from rhachet, then update getAllClaudeHooksOfBrainDir',
    });

  // v1 field order: event, matcher, timeout, author, kind, path, frame, args, command, when
  return lines
    .filter((line) => line.length > 0 && !line.startsWith('#'))
    .map((line) => line.split('\x1f'))
    .map((fields) => ({
      event: fields[0] ?? '',
      command: fields[8] ?? '',
      author: fields[3] ?? null,
    }))
    .filter((hook) => hook.event === input.event);
};

/**
 * .what = every hook claude runs from a brain dir's repo-level settings, in order
 * .why = rhachet >= 1.54 binds one dispatcher per event into the settings and lists the role hooks
 *        in `hooks.dispatch.manifest` beside them. a dispatcher is read as the hooks it runs, so a
 *        test asks about hooks and never about where rhachet writes them
 * .note = a hook listed for an event the settings do not dispatch is left out: claude never runs it
 */
export const getAllClaudeHooksOfBrainDir = (input: {
  brainDir: string;
}): ClaudeHookFound[] => {
  // refuse absent settings
  const settingsPath = path.join(input.brainDir, 'settings.of.repo.json');
  if (!fs.existsSync(settingsPath))
    throw new ConstraintError('repo claude settings absent', {
      where: settingsPath,
      hint: 'run `rhachet roles init` in the repo before you read its hooks',
    });

  // flatten the hooks of each event across matchers
  const settings: {
    hooks?: Record<
      string,
      { hooks?: { command?: string; author?: string }[] }[]
    >;
  } = JSON.parse(fs.readFileSync(settingsPath, 'utf8'));
  const hooksOfSettings = Object.entries(settings.hooks ?? {}).flatMap(
    ([event, matchers]) =>
      matchers
        .flatMap((matcher) => matcher.hooks ?? [])
        .map((hook) => ({
          event,
          command: hook.command ?? '',
          author: hook.author ?? null,
        })),
  );

  // read each dispatcher as the hooks it runs
  return hooksOfSettings.flatMap((hook) =>
    DISPATCHER_COMMAND.test(hook.command)
      ? getAllHooksOfManifest({
          manifestPath: path.join(input.brainDir, 'hooks.dispatch.manifest'),
          event: hook.event,
        })
      : [hook],
  );
};
