import type { PhoneAdapter, PhoneAdapterAny } from '../adapters/PhoneAdapter';

/**
 * .what = the receive an adapter declares, or null where the adapter is unknown or is the grove
 * .why = only an app adapter can listen; a receiver registered for any other has no receive to
 *        call, and keeps no daemon up
 */
export const getOnePhoneReceiveOfAdapter = (input: {
  name: string;
  adapters: Record<string, PhoneAdapterAny>;
}): PhoneAdapter['receive'] | null => {
  const adapter = input.adapters[input.name];
  if (adapter?.kind !== 'app') return null;
  return adapter.receive;
};
