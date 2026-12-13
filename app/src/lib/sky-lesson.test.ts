import test from "node:test";
import assert from "node:assert/strict";
import { fromLocal } from "./astro.ts";
import { observedSnapshot } from "./astronomy/observed.ts";
import { skyLesson, bearing } from "./sky-lesson.ts";
const lon = -4.767,
  instant = fromLocal(2026, 11, 13, 16, 57, lon);
test("same Moon: the observer's latitude changes the reason for the height", () => {
  const north = skyLesson(instant, 54.094, lon, instant),
    south = skyLesson(instant, -33.869, lon, instant);
  assert.match(north.orbit, /18.8° south/);
  assert.match(north.orbit, /low/);
  assert.match(north.motion, /descending/);
  assert.match(north.next ?? "", /11.0°/);
  assert.match(south.orbit, /high/);
  assert.match(south.motion, /descending/);
  assert.equal(skyLesson(instant, 54, lon, instant + 86400000).next, null);
});
test("high latitudes, opposite seasons and a full day match the observed direction", () => {
  for (const lat of [-90, -60, 0, 54, 90])
    for (const month of [5, 11])
      for (let i = 0; i < 24; i++) {
        const t = Date.UTC(2026, month, 21, i),
          sky = observedSnapshot(t, lat, lon),
          h = sky.moon.horizontal;
        const a = bearing(lat, sky.decDeg, (h.hourAngle * 180) / Math.PI);
        assert.ok(Math.abs(a.az - h.azimuthDeg) < 1e-6);
        const lesson = skyLesson(t, lat, lon, t);
        assert.doesNotMatch(JSON.stringify(lesson), /NaN|undefined/);
        if (h.apparentAltitudeDeg < 0)
          assert.match(lesson.position, /below|horizon/);
      }
});
