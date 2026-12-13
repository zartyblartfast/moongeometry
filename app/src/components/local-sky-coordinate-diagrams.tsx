import type { ReactNode } from "react";
import { altitudeDiagram, azimuthDiagram } from "@/lib/local-sky-diagrams";
import { deg1 } from "@/lib/astro";

type Point = { x: number; y: number };
export function AngleFigure({
  title,
  value,
  viewBox,
  origin,
  moon,
  arc,
  caption,
  children,
}: {
  title: string;
  value: string;
  viewBox: string;
  origin: Point;
  moon: Point;
  arc: string;
  caption: string;
  children: ReactNode;
}) {
  return (
    <figure className="flex items-center gap-3 border-t border-line py-2">
      <svg
        role="img"
        aria-label={`${title}: ${value}. ${caption}`}
        className="w-28 shrink-0 sm:w-36"
        viewBox={viewBox}
        textAnchor="middle"
        fontSize="14"
        fill="currentColor"
      >
        {children}
        <path
          d={arc}
          stroke="var(--color-gold)"
          strokeWidth="2.5"
          fill="none"
        />
        <line
          x1={origin.x}
          y1={origin.y}
          x2={moon.x}
          y2={moon.y}
          stroke="var(--color-silver)"
          strokeWidth="2"
        />
        <circle cx={origin.x} cy={origin.y} r="3" />
        <circle
          cx={moon.x}
          cy={moon.y}
          r="6"
          fill="var(--color-silver)"
          stroke="var(--color-bg)"
        />
      </svg>
      <figcaption>
        <strong className="block text-fg">
          {title} · {value}
        </strong>
        {caption}
      </figcaption>
    </figure>
  );
}
export function LocalSkyCoordinateDiagrams({
  alt,
  az,
  defined,
}: {
  alt: number;
  az: number;
  defined: boolean;
}) {
  const h = altitudeDiagram(alt),
    a = azimuthDiagram(az);
  return (
    <>
      <AngleFigure
        title="Apparent altitude"
        value={deg1(alt)}
        viewBox={h.viewBox}
        origin={h.observer}
        moon={h.moon}
        arc={h.angleArcPath}
        caption="Your level horizon is 0°. Up is positive, down is negative. Straight overhead is 90°."
      >
        <path
          d="M20 105 H161 M48 33 V177"
          stroke="currentColor"
          strokeDasharray="4 3"
        />
        <text x="155" y="98">
          0°
        </text>
      </AngleFigure>
      {defined ? (
        <AngleFigure
          title="Azimuth"
          value={deg1(az)}
          viewBox={a.viewBox}
          origin={a.centre}
          moon={a.moonDirection}
          arc={a.angleArcPath}
          caption="Turn clockwise from true north. East is 90°, south 180° and west 270°."
        >
          <circle
            cx={a.centre.x}
            cy={a.centre.y}
            r={a.radius}
            stroke="currentColor"
            fill="none"
          />
          <path d="M130 25 V74" stroke="currentColor" strokeDasharray="4 3" />
          <text x="130" y="17">
            N
          </text>
          <text x="193" y="79">
            E
          </text>
          <text x="130" y="140">
            S
          </text>
          <text x="67" y="79">
            W
          </text>
        </AngleFigure>
      ) : (
        <p>Directly overhead or underfoot, azimuth is undefined.</p>
      )}
    </>
  );
}
export function MeridianHeight({ lat, dec }: { lat: number; dec: number }) {
  return (
    <p className="pb-2">
      For this declination at upper transit, geometric altitude = 90° −
      |latitude − declination| ≈ {deg1(90 - Math.abs(lat - dec))}. The silver
      arc shows standard-atmosphere apparent altitude and accounts for your
      changing viewpoint as Earth turns.
    </p>
  );
}
