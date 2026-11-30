/**
 * .what = clamps on rhachet's clone screen classifier, the read `clone say` gates each phone text
 *         on: it reads a box whose top rule carries the seat label, it reads a bare box as it
 *         always has, and it never reads a clear box at focus over a human's typed text
 *
 * .why  = claude code draws the seat name into the input box top rule. a classifier that reads
 *         only a bare rule finds no box, says `focus-unrecognized`, and `clone say` withholds every
 *         phone text to that seat; a false clear pastes a phone text over a human's half-typed turn
 *
 * .note = each case feeds the installed classifier one rendered screen; no pty, no clone. each
 *         given cites its entry in the experience inventory of the route that found it
 * .note = the clamp asserts what the phone needs, never one cure's grammar: a labeled box reads
 *         `input` (entries 6, 9), and typed text under a shape the cure may or may not read never
 *         reads a clear box at focus (entries 14, 21)
 */
import { MalfunctionError } from 'helpful-errors';
import { dirname, join } from 'node:path';
import { given, then, useThen, when } from 'test-fns';

import { asErrorCode } from '@src/infra/errors/asErrorCode';

/**
 * .what = the shape of rhachet's screen classifier, as this suite calls it
 * .why = rhachet exports no classifier, so the suite declares the one call it makes
 * .note = an intentional mirror of a foreign contract, the sdk-boundary case of
 *         rule.forbid.io-as-interfaces: it names the one call into rhachet's untyped dist, and is
 *         dropped once rhachet exports a typed classifier. `rows` and `computeCloneInputState`
 *         are rhachet's own names, kept verbatim
 */
type ComputeCloneInputState = (input: {
  screen: { lines: string[]; linesBright: string[]; rows: number };
  message: string;
}) => { focus: string; input: string };

/**
 * .what = the path of the rhachet entry this package finds
 * .why = an absent package is an install fault, named apart from a moved file
 */
const getPathOfRhachet = (): string => {
  try {
    return require.resolve('rhachet');
  } catch (error) {
    if (asErrorCode({ error }) !== 'MODULE_NOT_FOUND') throw error;
    throw new MalfunctionError('rhachet is not installed', {
      hint: 'run pnpm install; rhachet is a devDependency of this package',
    });
  }
};

/**
 * .what = the classifier from rhachet's package exports, or null while none exists
 * .why = once rhachet exports it, the export wins, and getClassifierFromDist is deleted
 * .note = require caches the entry, so the probe loads rhachet once per suite
 */
const getClassifierFromExport = (input: {
  pathOfRhachet: string;
}): ComputeCloneInputState | null => {
  const pkg: { computeCloneInputState?: unknown } = require(input.pathOfRhachet);
  if (typeof pkg.computeCloneInputState !== 'function') return null;

  // note: rhachet's entry is untyped here, so the shape is asserted above, then cast
  return pkg.computeCloneInputState as ComputeCloneInputState;
};

/**
 * .what = the classifier from its file in rhachet's dist, the same file the host loads
 * .why = no package export reaches it today
 * .note = each break (file moved, export renamed) fails loud with a MalfunctionError that names
 *         the path and the fix
 */
const getClassifierFromDist = (input: {
  pathOfRhachet: string;
}): ComputeCloneInputState => {
  const pathOfClassifier = join(
    dirname(input.pathOfRhachet),
    'domain.operations/clone/screen/computeCloneInputState.js',
  );

  // load the classifier file; a moved file names the fix, any other error is rethrown as is
  const mod: { computeCloneInputState?: unknown } = (() => {
    try {
      return require(pathOfClassifier);
    } catch (error) {
      if (asErrorCode({ error }) !== 'MODULE_NOT_FOUND') throw error;
      throw new MalfunctionError('rhachet classifier not found at its known path', {
        pathOfClassifier,
        hint: 'rhachet moved computeCloneInputState; repoint this clamp, or load it via a package export if rhachet added one',
      });
    }
  })();

  // a renamed export fails as loud as a moved file
  const classifier = mod.computeCloneInputState;
  if (typeof classifier !== 'function')
    throw new MalfunctionError('rhachet classifier file lacks its export', {
      pathOfClassifier,
      exportExpected: 'computeCloneInputState',
      hint: 'rhachet renamed the export; repoint this clamp to the new name',
    });

  // note: rhachet's dist is untyped here, so the shape is asserted above, then cast;
  //       drop the cast once rhachet exports a typed classifier
  return classifier as ComputeCloneInputState;
};

/**
 * .what = loads the screen classifier of the rhachet this package depends on
 * .why = the phone delivers only when the receiver's host reads its box; that read is rhachet's
 *        classifier
 */
const getClassifier = (): ComputeCloneInputState => {
  const pathOfRhachet = getPathOfRhachet();
  return (
    getClassifierFromExport({ pathOfRhachet }) ??
    getClassifierFromDist({ pathOfRhachet })
  );
};

// rule lengths match the measured fixture of the cure; each clears its floor of 20 `─`
const RULE_BARE = '─'.repeat(40);
const RULE_LABELED = `${'─'.repeat(30)} mechanic ─`;
const RULE_STATUS = `${'─'.repeat(30)} 87% of weekly limit ─`;

// the one read that lets a say paste; `input` alone is not the guard, since an unrecognized
// screen reports `clear` too and the say is withheld by focus
const SAY_PERMITTED = { focus: 'input', input: 'clear' };

/**
 * .what = a rendered screen: a prior turn, the input box, any lines beneath it
 * .why = the classifier reads the box as the band between rules at the viewport foot
 */
const genScreen = (input: {
  top: string;
  box: string;
  boxBright: string;
  beneath: string[];
}): { lines: string[]; linesBright: string[]; rows: number } => {
  const linesHead = ['● the lesson reservation tests pass', ''];
  const lines = [
    ...linesHead,
    input.top,
    input.box === '' ? '❯' : `❯ ${input.box}`,
    RULE_BARE,
    ...input.beneath,
  ];
  const linesBright = [
    ...linesHead,
    input.top,
    input.boxBright === '' ? '❯' : `❯ ${input.boxBright}`,
    RULE_BARE,
    ...input.beneath,
  ];
  return { lines, linesBright, rows: lines.length };
};

describe('rhachet: clone screen classifier reads a labeled box, reads a bare box as before, and never pastes over a human', () => {
  const message = 'pause the board rental migration';

  given('[case1] entry 6: an idle box whose top rule carries the seat label', () => {
    when('[t0] the screen is classified', () => {
      const classified = useThen('the classifier reads the screen', async () =>
        getClassifier()({
          screen: genScreen({
            top: RULE_LABELED,
            box: 'Try "edit the forecast widget"',
            boxBright: '',
            beneath: [],
          }),
          message,
        }),
      );

      then('focus reads input, so a phone text can be said', () => {
        expect(classified.focus).toEqual('input');
      });

      then('the region reads clear', () => {
        expect(classified.input).toEqual('clear');
      });
    });
  });

  given('[case2] entry 7: an idle box with bare rules', () => {
    when('[t0] the screen is classified', () => {
      const classified = useThen('the classifier reads the screen', async () =>
        getClassifier()({
          screen: genScreen({
            top: RULE_BARE,
            box: 'Try "edit the forecast widget"',
            boxBright: '',
            beneath: [],
          }),
          message,
        }),
      );

      then('focus reads input, as before the cure', () => {
        expect(classified.focus).toEqual('input');
      });

      then('the region reads clear', () => {
        expect(classified.input).toEqual('clear');
      });
    });
  });

  given('[case3] entry 9: a labeled box where a human has typed text', () => {
    when('[t0] the screen is classified', () => {
      const classified = useThen('the classifier reads the screen', async () =>
        getClassifier()({
          screen: genScreen({
            top: RULE_LABELED,
            box: 'also check the wetsuit stock',
            boxBright: 'also check the wetsuit stock',
            beneath: [],
          }),
          message,
        }),
      );

      then('focus reads input', () => {
        expect(classified.focus).toEqual('input');
      });

      then('the region reads dirty, so the text waits', () => {
        expect(classified.input).toEqual('dirty');
      });
    });
  });

  given('[case4] entry 14: a labeled box with typed text and a labeled line beneath it', () => {
    when('[t0] the screen is classified', () => {
      const classified = useThen('the classifier reads the screen', async () =>
        getClassifier()({
          screen: genScreen({
            top: RULE_LABELED,
            box: 'also check the wetsuit stock',
            boxBright: 'also check the wetsuit stock',
            beneath: [RULE_STATUS],
          }),
          message,
        }),
      );

      then('it never reads a clear box at focus, so the text never pastes over the human', () => {
        expect({ focus: classified.focus, input: classified.input }).not.toEqual(
          SAY_PERMITTED,
        );
      });
    });
  });

  given('[case5] entry 21: typed text under a top rule whose label carries a `─` of its own', () => {
    when('[t0] the screen is classified', () => {
      const classified = useThen('the classifier reads the screen', async () =>
        getClassifier()({
          screen: genScreen({
            top: `${'─'.repeat(30)} surf─school ─`,
            box: 'also check the wetsuit stock',
            boxBright: 'also check the wetsuit stock',
            beneath: [],
          }),
          message,
        }),
      );

      then('it never reads a clear box at focus, whether or not the cure reads this label', () => {
        expect({ focus: classified.focus, input: classified.input }).not.toEqual(
          SAY_PERMITTED,
        );
      });
    });
  });

  given('[case6] entry 6: the shape of a captured viewport, an idle labeled box over a status line', () => {
    when('[t0] the screen is classified', () => {
      const classified = useThen('the classifier reads the screen', async () =>
        getClassifier()({
          // lines from a capture of claude code (2026-10-15): the labeled top rule, a bare `❯`, the
          // bare bottom rule, the mode line beneath. the capture elides each rule's width, so the
          // widths come from the fixture of the cure
          screen: genScreen({
            top: RULE_LABELED,
            box: '',
            boxBright: '',
            beneath: ['  ⏵⏵ auto mode on (shift+tab to cycle) · ← for agents'],
          }),
          message,
        }),
      );

      then('focus reads input', () => {
        expect(classified.focus).toEqual('input');
      });

      then('the region reads clear', () => {
        expect(classified.input).toEqual('clear');
      });
    });
  });

  given('[case7] entry 7: an idle box with bare rules, under the hint line claude draws above it', () => {
    when('[t0] the screen is classified', () => {
      const classified = useThen('the classifier reads the screen', async () => {
        const screen = genScreen({
          top: RULE_BARE,
          box: '',
          boxBright: '',
          beneath: [],
        });
        const lineHint = 'new task? /clear to save 120k tokens';
        const index = screen.lines.indexOf(RULE_BARE);
        return getClassifier()({
          screen: {
            lines: [
              ...screen.lines.slice(0, index),
              lineHint,
              ...screen.lines.slice(index),
            ],
            linesBright: [
              ...screen.linesBright.slice(0, index),
              lineHint,
              ...screen.linesBright.slice(index),
            ],
            rows: screen.rows + 1,
          },
          message,
        });
      });

      then('the hint line changes no read: focus input, region clear', () => {
        expect({ focus: classified.focus, input: classified.input }).toEqual(
          SAY_PERMITTED,
        );
      });
    });
  });
});
