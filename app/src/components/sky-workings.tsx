import { Body, Illumination, SiderealTime } from "astronomy-engine";
import { deg1, formatClock, formatUtcClock } from "@/lib/astro";
import { bearing } from "@/lib/sky-lesson";

export function SkyWorkings({
  lat,
  lon,
  instant,
  orbit,
  dec,
  hour,
  ra,
}: {
  lat: number;
  lon: number;
  instant: number;
  orbit: number;
  dec: number;
  hour: number;
  ra: number;
}) {
  const direction = bearing(lat, dec, hour);
  const sidereal = (SiderealTime(new Date(instant)) * 15 + lon + 360) % 360;
  const phase = Illumination(Body.Moon, new Date(orbit)).phase_angle;
  const fraction = (1 + Math.cos((phase * Math.PI) / 180)) / 2;
  const label = "cursor-pointer py-2 font-semibold text-fg hover:text-gold";
  return (
    <div className="divide-y divide-line border-y border-line [overflow-wrap:anywhere]">
      <details>
        <summary className={label}>Which way? Azimuth</summary>
        <p>
          Project the Moon’s direction onto the ground. East and north are the
          two components of that projection. Negative values point west and
          south.
        </p>
        <div className="my-2 font-mono text-xs leading-5">
          <p>E = −cos δ sin H ≈ {direction.east.toFixed(4)}</p>
          <p>
            N = sin δ cos φ − cos δ cos H sin φ ≈ {direction.north.toFixed(4)}
          </p>
          <p>
            {direction.defined
              ? `A = atan2(E, N) mod 360° ≈ ${deg1(direction.az)}`
              : "No horizontal direction at the zenith or nadir."}
          </p>
        </div>
        <p className="pb-3">
          Measure clockwise from true north. Using both signs selects the
          correct quadrant.
        </p>
      </details>
      <details>
        <summary className={label}>From longitude to hour angle</summary>
        <p>
          Earth turns 360° in one mean solar day. Each degree east adds four
          minutes to UTC; each degree west subtracts four.
        </p>
        <p className="my-2 font-mono text-xs">
          {formatUtcClock(instant)} UTC {lon < 0 ? "−" : "+"}{" "}
          {Math.abs(lon * 4).toFixed(3)} min → {formatClock(instant, lon)} mean
          solar (clocks shown to the minute)
        </p>
        <p>
          For the Moon we need Earth’s rotation relative to the stars. Subtract
          the Moon’s right ascension (its position along the celestial equator)
          from local sidereal time, both in degrees.
        </p>
        <p className="my-2 font-mono text-xs">
          H ≈ {sidereal.toFixed(3)}° − {ra.toFixed(3)}° ≡ {hour.toFixed(3)}°
          (wrapped to ±180°)
        </p>
        <p className="pb-3">
          Positive is west of the meridian. Declination is the other coordinate:
          the angle north or south of the equator after shifting the viewpoint
          from Earth’s centre to you.
        </p>
      </details>
      <details>
        <summary className={label}>Why this much of the Moon is lit</summary>
        <p>
          Imagine standing on the Moon. The angle between the Sun and Earth is
          the phase angle, i. At 0° we see the sunlit half face on; at 90° we
          see half of the disc lit.
        </p>
        <p className="py-2 font-mono text-xs">
          (1 + cos {phase.toFixed(2)}°) / 2 ≈ {(fraction * 100).toFixed(1)}%
        </p>
      </details>
      <details>
        <summary className={label}>How rise and set are found</summary>
        <p className="pb-3">
          For the selected mean-solar day, the app follows both moving bodies
          and narrows down each horizon crossing. An upward crossing is a rise;
          a downward one is a set. The Moon’s centre crosses 0° apparent
          altitude. For the Sun’s upper edge, the centre is 50′ below level
          geometrically: 16′ for its radius plus 34′ for refraction. The drawn
          arcs instead hold orbital positions fixed.
        </p>
      </details>
    </div>
  );
}
