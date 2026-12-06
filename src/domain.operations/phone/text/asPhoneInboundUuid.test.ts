import { given, then, when } from 'test-fns';

import { asPhoneInboundUuid } from './asPhoneInboundUuid';

const UUID_SHAPE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-5[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

describe('asPhoneInboundUuid', () => {
  given('[case1] one far-end id from one slack workspace', () => {
    const reach = 'phone://slack=sandpine';
    const exid = '1764460800.000900';

    when('[t0] the uuid is cast twice', () => {
      const first = asPhoneInboundUuid({ reach, exid });
      const second = asPhoneInboundUuid({ reach, exid });

      then(
        'both casts yield the same uuid, so a redelivery lands one record',
        () => {
          expect(second).toEqual(first);
        },
      );

      then('it has the v5 shape', () => {
        expect(first).toMatch(UUID_SHAPE);
      });
    });

    when('[t1] another far-end id is cast', () => {
      const first = asPhoneInboundUuid({ reach, exid });
      const other = asPhoneInboundUuid({ reach, exid: '1764460800.000901' });

      then('it yields another uuid', () => {
        expect(other).not.toEqual(first);
      });
    });

    when('[t2] the same id is cast for another adapter', () => {
      const first = asPhoneInboundUuid({ reach, exid });
      const other = asPhoneInboundUuid({
        reach: 'phone://teams=sandpine',
        exid,
      });

      then('it yields another uuid, so two apps never collide', () => {
        expect(other).not.toEqual(first);
      });
    });

    when('[t3] the same id is cast for another workspace of slack', () => {
      const first = asPhoneInboundUuid({ reach, exid });
      const other = asPhoneInboundUuid({
        reach: 'phone://slack=tidepool',
        exid,
      });

      then('it yields another uuid, so two workspaces never collide', () => {
        expect(other).not.toEqual(first);
      });
    });
  });
});
