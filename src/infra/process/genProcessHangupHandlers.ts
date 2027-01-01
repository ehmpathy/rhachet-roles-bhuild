/**
 * .what = registers one handler for SIGHUP; returns the call that unregisters it
 * .why = a long-lived worker reloads on SIGHUP (the exchange reconciles its tethers, F23); a
 *        handler also stops node's default for SIGHUP, which is to end the process
 */
export const genProcessHangupHandlers = (input: {
  onHangup: () => void;
}): { delHandlers: () => void } => {
  process.on('SIGHUP', input.onHangup);
  return {
    delHandlers: () => {
      process.off('SIGHUP', input.onHangup);
    },
  };
};
