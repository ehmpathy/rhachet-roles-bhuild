/**
 * .what = the groves of a forest this laptop tethers: every grove but itself
 * .why = a laptop's own record sits in its forest when the supervisor runs there; a tether to itself
 *        would loop its own spool, so the start and the reconcile both read the forest through this
 */
export const getAllPhoneGrovesToTether = (input: {
  groves: string[];
  groveSelf: string;
}): string[] => input.groves.filter((grove) => grove !== input.groveSelf);
