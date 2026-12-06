/**
 * .what = the key=value parts of a `phone://` address, in the order typed
 * .why = the first key names the adapter, so the order is part of the sense; a part with no key
 *        is dropped, and the cast it feeds refuses the address that results. one parse serves the
 *        core's cast and each adapter's read of its own canonical address
 */
export const asPhoneAddressParts = (input: {
  raw: string;
}): { key: string; value: string }[] =>
  input.raw
    .slice('phone://'.length)
    .split('/')
    .flatMap((segment) => {
      const at = segment.indexOf('=');
      return at < 1
        ? []
        : [{ key: segment.slice(0, at), value: segment.slice(at + 1) }];
    });
