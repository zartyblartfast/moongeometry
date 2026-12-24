import { observedSnapshot } from "./astronomy/observed.ts";
export type Body = "moon" | "sun";
export type Direction = { m: number; a: number; h: number };
export function directions(s: ReturnType<typeof observedSnapshot>) {
  return (["moon", "sun"] as const).map((id) => {
    const v = s[id].horizontal;
    return {
      id,
      a: v.azimuthDeg,
      h: v.apparentAltitudeDeg,
      geo: v.altitudeDeg,
      col: id === "moon" ? "#e1edff" : "#ffca6d",
      name: id === "moon" ? "Moon" : "Sun",
    };
  });
}
export function anniversary(t: number, lon: number) {
  const d = new Date(t + lon * 240000),
    month = d.getUTCMonth();
  d.setUTCFullYear(d.getUTCFullYear() + 1);
  if (month !== d.getUTCMonth()) d.setUTCDate(0);
  return t + Math.round((+d - lon * 240000 - t) / 86400000) * 86400000;
}
export function phaseOfDay(g: number) {
  return g >= -50 / 60
    ? "Daylight"
    : g > -6
      ? "Civil twilight"
      : g > -12
        ? "Nautical twilight"
        : g > -18
          ? "Astronomical twilight"
          : "Night";
}
// Store a single day's ephemerides in sky coordinates, independent of camera rotation.
export function daySampler(start: number, lat: number, lon: number) {
  const samples = new Map<number, ReturnType<typeof observedSnapshot>>();
  return function dailySegments(id: Body, end: number) {
    function at(m: number) {
      let s = samples.get(m);
      if (!s) {
        s = observedSnapshot(start + 60000 * m, lat, lon);
        samples.set(m, s);
      }
      const v = s[id].horizontal;
      return { m, a: v.azimuthDeg, h: v.apparentAltitudeDeg };
    }
    function crossing(l: Direction, r: Direction) {
      for (let i = 0; i < 12; i++) {
        const mid = at((l.m + r.m) / 2);
        if (mid.h >= 0 === l.h >= 0) l = mid;
        else r = mid;
      }
      return { ...at((l.m + r.m) / 2), h: 0 };
    }
    let prev = at(0),
      part = prev.h >= 0 ? [prev] : [];
    const lines: Direction[][] = [];
    function add(next: Direction) {
      if (prev.h >= 0 !== next.h >= 0) {
        part.push(crossing(prev, next));
        if (next.h < 0) {
          lines.push(part);
          part = [];
        }
      }
      if (next.h >= 0) part.push(next);
      prev = next;
    }
    while (prev.m < end) {
      const next = at(Math.min(end, prev.m + 8));
      if (Math.min(Math.abs(prev.h), Math.abs(next.h)) < 0.08)
        for (let m = prev.m + 1; m < next.m; m++) add(at(m));
      add(next);
    }
    if (part.length > 1) lines.push(part);
    return lines;
  };
}
