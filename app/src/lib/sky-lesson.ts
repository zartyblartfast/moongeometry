import { compass, deg1, formatClock } from "./astro.ts";
import { observedSnapshot } from "./astronomy/observed.ts";

// Project the equatorial direction on the observer's east and north axes.
export function bearing(
  latitude: number,
  declination: number,
  hourAngle: number,
) {
  const rad = Math.PI / 180,
    p = latitude * rad,
    d = declination * rad,
    h = hourAngle * rad;
  const east = -Math.cos(d) * Math.sin(h);
  const north =
    Math.sin(d) * Math.cos(p) - Math.cos(d) * Math.sin(p) * Math.cos(h);
  return {
    east,
    north,
    az: (Math.atan2(east, north) / rad + 360) % 360,
    defined: Math.hypot(east, north) > 1e-9,
  };
}

function latitudeText(v: number) {
  return Math.abs(v) < 0.05
    ? "on the equator"
    : `${deg1(Math.abs(v))} ${v > 0 ? "north" : "south"}`;
}
function height(h: number) {
  return Math.abs(h) < 0.05
    ? "on the horizon"
    : `${deg1(Math.abs(h))} ${h > 0 ? "above" : "below"} the horizon`;
}

export function skyLesson(
  t: number,
  lat: number,
  lon: number,
  orbit: number,
  simulated = orbit !== t,
  arcTop?: number | null,
) {
  const sky = observedSnapshot(t, lat, lon, orbit);
  const {
    apparentAltitudeDeg: alt,
    azimuthDeg: az,
    hourAngle,
  } = sky.moon.horizontal;
  const dec = sky.decDeg,
    gap = Math.abs(lat - dec);
  const position =
    Math.abs(alt) > 89.95
      ? `The Moon is almost directly ${alt > 0 ? "overhead" : "beneath you"}.`
      : `The Moon is ${height(alt)}${Math.abs(lat) === 90 ? "" : `, towards ${compass(az)}`}.`;
  const side =
    Math.abs(dec) < 0.05
      ? "on the celestial equator"
      : `${latitudeText(dec)} of the celestial equator`;
  const orbitText = `Extend the green equator in Orbital geometry into the sky. The Moon is ${side}. That’s its declination.`;
  const overhead =
    Math.abs(lat) < 0.05 ? "on that equator" : latitudeText(lat) + " of it";
  const relation =
    Math.min(Math.abs(dec), Math.abs(lat)) < 0.05
      ? ""
      : lat * dec < 0
        ? "They’re on opposite sides, so add the angles. "
        : "They’re on the same side, so take the difference. ";
  const geometry = `Your latitude places the point overhead ${overhead}. ${relation}A Moon at this declination passes about ${deg1(gap)} from overhead.`;
  const top = arcTop ?? 90 - gap;
  const arc = top > 60 ? "high " : top < 30 ? "low " : "";
  const result =
    top < -0.05
      ? "Even the top of the illustrated arc is below your horizon."
      : top < 0.05
        ? "The illustrated arc just grazes your horizon."
        : `The ${arc}silver arc in Local sky path peaks at about ${deg1(top)} above the horizon.`;
  // Use actual nearby heights, not the sign of H: orbital motion can dominate near a pole.
  function sample(dt: number) {
    return observedSnapshot(t + dt, lat, lon, simulated ? orbit : orbit + dt)
      .moon.horizontal.apparentAltitudeDeg;
  }
  const delta = sample(60000) - sample(-60000);
  const motion =
    Math.abs(delta) < 0.002
      ? "Its height is changing very little."
      : `It’s ${delta > 0 ? "climbing" : "descending"} now.`;
  const hour = (Math.abs(hourAngle) * 180) / Math.PI;
  const rotation =
    Math.abs(lat) === 90
      ? "At the pole, Earth’s spin changes the direction around your horizon, not the height of a fixed direction in space."
      : `Earth turns east, so the Moon appears to travel west. ${hour < 0.1 ? "It’s crossing your north–south line (the meridian)." : hour > 179.9 ? "It’s near the bottom of its daily arc." : hourAngle > 0 ? "It has already crossed your north–south line (the meridian) and is on the western half of its arc." : "It’s on the eastern half of its arc, before it crosses your north–south line (the meridian)."}`;
  return {
    position,
    orbit: orbitText + " " + geometry + " " + result,
    motion: rotation + " " + (simulated ? "" : motion),
    next: simulated
      ? null
      : `At ${formatClock(t + 3600000, lon)} mean solar time, one hour later, the Moon will be ${height(sample(3600000))}.`,
  };
}
