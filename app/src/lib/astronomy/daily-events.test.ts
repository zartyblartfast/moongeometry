import assert from "node:assert/strict";
import test from "node:test";
import { fromLocal } from "../astro.ts";
import * as astro from "./observed.ts";

// Skyfield DE421, WGS84 sea level. Moon centre at -0.57387549 degrees;
// conventional solar upper limb at geometric centre altitude -50 arcmin.
test("daily events follow moving bodies on the selected mean-solar date", () => {
  const midnight = fromLocal(2026, 11, 13, 0, 0, -4.767);
  assert.equal(typeof astro.dailyEvents, "function");
  const { moon, sun } = astro.dailyEvents(midnight, 54.094, -4.767);
  for (const [actual, utc] of [
    [moon.rise, "11:35:31"],
    [moon.set, "20:09:56"],
    [sun.rise, "08:30:26"],
    [sun.set, "15:55:53"],
  ] as const) {
    assert.ok(
      actual !== null &&
        Math.abs(actual - Date.parse(`2026-12-13T${utc}Z`)) < 3000,
      utc,
    );
  }
});
// JPL Horizons API: COMMAND=301, CENTER=coord@399, GEODETIC lon,lat,0 km,
// QUANTITIES=4,10, EXTRA_PREC=YES, airless, UT. No live network in tests.
for (const [lat, lon, utc, az, alt] of [
  [54.094, -4.767, "2026-12-13T17:16:04.080Z", 201.269042683, 14.784731936],
  [54.094, -4.767, "2026-12-13T11:35:31Z", 124.113773749, -0.57475856],
  [54.094, -4.767, "2026-12-13T20:09:56Z", 238.835738041, -0.57306631],
  [-33.869, 151.209, "2026-06-29T10:00:00Z", 97.249280968, 44.120144528],
  [-0.181, -78.467, "2026-03-19T12:00:00Z", 86.026421681, 4.213882878],
] as const) {
  test(`Horizons geometric Moon at ${lat}, ${lon} on ${utc}`, () => {
    const h = astro.observedSnapshot(Date.parse(utc), lat, lon).moon.horizontal;
    assert.ok(Math.abs(h.azimuthDeg - az) < 0.01);
    assert.ok(Math.abs(h.altitudeDeg - alt) < 0.01);
  });
}
test("missing rise is not polar day; high latitude Sun can stay up or down", () => {
  const { moon } = astro.dailyEvents(Date.UTC(2026, 11, 1), 51.5, 0);
  assert.equal(moon.rise, null);
  assert.ok(moon.set);
  assert.equal(moon.alwaysUp, false);
  for (const lat of [89, -89])
    assert.deepEqual(astro.dailyEvents(Date.UTC(2026, 5, 21), lat, 0).sun, {
      rise: null,
      set: null,
      alwaysUp: lat > 0,
    });
});

// Skyfield DE421 as above. Check the UTC calendar day on both sides of midnight.
for (const [lat, lon, month, day, expected] of [
  [
    -33.869,
    151.209,
    6,
    29,
    ["06-29T06:01:30", "06-28T20:24:43", "06-28T21:01:01", "06-29T06:56:13"],
  ],
  [
    -0.181,
    -78.467,
    3,
    19,
    ["03-19T11:40:11", "03-20T00:00:37", "03-19T11:18:17", "03-19T23:24:47"],
  ],
] as const) {
  test(`events across UTC midnight at ${lat}, ${lon}`, () => {
    const { moon, sun } = astro.dailyEvents(
      fromLocal(2026, month - 1, day, 0, 0, lon),
      lat,
      lon,
    );
    const times = [moon.rise, moon.set, sun.rise, sun.set];
    expected.forEach((utc, i) => {
      const time = times[i];
      assert.ok(
        time != null && Math.abs(time - Date.parse(`2026-${utc}Z`)) < 5000,
        utc,
      );
    });
  });
}
