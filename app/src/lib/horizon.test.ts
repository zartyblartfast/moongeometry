import test from "node:test";
import assert from "node:assert/strict";
import { daySampler, anniversary, phaseOfDay, directions } from "./horizon.ts";
import { fromLocal } from "./astro.ts";
import { observedSnapshot } from "./astronomy/observed.ts";
test("Horizon trails stop at apparent centre crossings and the chosen minute", () => {
  const start = fromLocal(2026, 11, 13, 0, 0, -4.767),
    sample = daySampler(start, 54.094, -4.767);
  const [line] = sample("moon", 1017);
  assert.ok(
    Math.abs(start + line[0].m * 60000 - Date.parse("2026-12-13T11:35:31Z")) <
      3000,
  );
  assert.equal(line[0].h, 0);
  assert.equal(line.at(-1)?.m, 1017);
  assert.equal(line.at(-1)?.h.toFixed(1), "14.8");
  assert.deepEqual(sample("moon", 0), []);
  const [sun] = sample("sun", 1440);
  assert.equal(sun[0].h, 0);
  assert.equal(sun.at(-1)?.h, 0);
  assert.ok(sun.every((p) => p.h >= 0));
});
test("Polar days, polar nights and midnight splits stay separate", () => {
  const start = Date.UTC(2026, 11, 21);
  assert.deepEqual(daySampler(start, 90, 0)("sun", 1440), []);
  const [day] = daySampler(start, -90, 0)("sun", 1440);
  assert.equal(day[0].m, 0);
  assert.equal(day.at(-1)?.m, 1440);
  const moon = daySampler(
    fromLocal(2026, 11, 23, 0, 0, -74),
    40.7,
    -74,
  )("moon", 1440);
  assert.equal(moon.length, 2);
  assert.ok(moon[0].at(-1)!.m < moon[1][0].m);
});
test("Annual stepping preserves local February 29 at longitudes either side of UTC", () => {
  for (const lon of [-175, 175])
    for (const hour of [0, 23])
      assert.equal(
        anniversary(fromLocal(2028, 1, 29, hour, 25, lon), lon),
        fromLocal(2029, 1, 28, hour, 25, lon),
      );
});
test("Twilight uses geometric altitude; readouts use apparent altitude including the supplied orbit clock", () => {
  assert.deepEqual([2, -4, -10, -16, -20].map(phaseOfDay), [
    "Daylight",
    "Civil twilight",
    "Nautical twilight",
    "Astronomical twilight",
    "Night",
  ]);
  const t = Date.UTC(2026, 11, 13);
  const s = observedSnapshot(t, 54, -4, t + 86400000);
  for (const b of directions(s)) {
    assert.equal(b.a, s[b.id].horizontal.azimuthDeg);
    assert.equal(b.h, s[b.id].horizontal.apparentAltitudeDeg);
    assert.equal(b.geo, s[b.id].horizontal.altitudeDeg);
  }
});
