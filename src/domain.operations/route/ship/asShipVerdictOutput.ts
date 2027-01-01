export const LINE_WIDTH_MAX = 100;

export interface ShipVerdict {
  passed: boolean;
  /** one line; read by the guard */
  reason: string;
  /** lines printed after the reason; a url or a command may run long, alone on its line */
  lines: string[];
}

/**
 * .what = renders a verdict in the grammar the guard reads: `passed:` then `reason:`
 * .why = the reason line comes first, before any pasted text, so the guard reads it first
 */
export const asShipVerdictOutput = (input: {
  mechanism: string;
  verdict: ShipVerdict;
}): string => {
  const nested = asTreeLines({ lines: input.verdict.lines });
  return [
    input.verdict.passed ? '🦫 all square' : '🦫 not yet...',
    '',
    `🌲 route.ship.judge --mechanism ${input.mechanism}`,
    `   ├─ passed: ${input.verdict.passed}`,
    `   ${nested.length ? '├' : '└'}─ reason: ${input.verdict.reason}`,
    ...nested,
  ].join('\n');
};

/**
 * .what = nests the lines under the reason, in the tree the verdict is printed in
 * .why = at most one blank `│` in a sequence, none at the end, and the last branch carries text
 */
const asTreeLines = (input: { lines: string[] }): string[] => {
  const kept: string[] = [];
  for (const line of input.lines) {
    const isBlank = !line.trim();
    const prior = kept[kept.length - 1];
    if (isBlank && (prior === undefined || prior === '')) continue;
    kept.push(isBlank ? '' : line.trimStart());
  }
  while (kept.length && kept[kept.length - 1] === '') kept.pop();
  if (!kept.length) return [];
  const lastIndex = kept.length - 1;
  const nested = kept.flatMap((line, index) => {
    if (!line) return ['   │'];
    if (index === lastIndex) return [`   └─ ${line.replace(/^[├└]─ /, '')}`];
    return [`   │  ${line}`];
  });
  return ['   │', ...nested];
};

/**
 * .what = wraps a sentence at the line width, so no line overflows a terminal
 */
export const asWrappedLines = (input: {
  text: string;
  indent: string;
}): string[] => {
  const lines: string[] = [];
  let line = input.indent;
  for (const word of input.text.split(/\s+/).filter(Boolean)) {
    if (line.length + word.length + 1 > LINE_WIDTH_MAX && line.trim()) {
      lines.push(line);
      line = input.indent;
    }
    line += (line.trim() ? ' ' : '') + word;
  }
  if (line.trim()) lines.push(line);
  return lines;
};
