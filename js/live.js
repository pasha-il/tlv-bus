// Источник живых данных. Экраны знают только этот интерфейс:
//   positions(lineRefs, now) → Promise<{ positions: Map<rideKey, {at, lat, lon}>, failed: boolean }>
// Прокси к SIRI минтранса подключается сюда же вторым классом.
import { LIVE_MAX_AGE, MIN, toPositions } from './core.js';
import { list, iso } from './stride.js';

export class StrideLive {
  #cache = new Map();

  async positions(refs, now) {
    let failed = false;
    const rows = await Promise.all([...new Set(refs)].map(async ref => {
      const hit = this.#cache.get(ref);
      if (hit && now - hit.at < 45_000) return hit.rows;
      try {
        const fresh = await list('siri_vehicle_locations', {
          siri_routes__line_ref: ref,
          recorded_at_time_from: iso(now - LIVE_MAX_AGE),
          recorded_at_time_to: iso(now + MIN), // в базе есть записи с годом 2038
          order_by: 'recorded_at_time desc', limit: 400,
        });
        this.#cache.set(ref, { at: now, rows: fresh });
        return fresh;
      } catch { failed = true; return hit?.rows ?? []; }
    }));
    return { positions: toPositions(rows.flat(), now), failed };
  }
}
