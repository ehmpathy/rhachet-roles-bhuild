/**
 * .what = whether a `get` carries the seam's flags without the gate mode that reads them
 * .why  = `--into`, `--from`, `--mode` mean naught to a plain queue read; a call that gives one
 *         meant the gate, so it is refused where the omitted `--when gate.release` can be named
 */
export const isRadioGateFlagsGivenWithoutGate = (input: {
  verb: string;
  isGate: boolean;
  named: { into?: string; from?: string; mode?: string };
}): boolean => {
  if (input.verb !== 'get') return false;
  if (input.isGate) return false;
  const { into, from, mode } = input.named;
  return [into, from, mode].some((flag) => flag !== undefined);
};
