import { asCallNote } from './getShipVerdict';

describe('asCallNote', () => {
  test('a one-way call reads as one-way', () => {
    expect(
      asCallNote({ head: { revoke: 'one-way', confidence: '90%' } }),
    ).toEqual('one-way');
  });
  test('a two-way call reads as how sure', () => {
    expect(
      asCallNote({ head: { revoke: 'two-way', confidence: '70%' } }),
    ).toEqual('70%');
  });
  test('a call with neither reads as no note', () => {
    expect(asCallNote({ head: { revoke: 'two-way' } })).toEqual(null);
  });
});
