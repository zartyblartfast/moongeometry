import { declinationDiagram } from "@/lib/declination-diagram";
import { deg1 } from "@/lib/astro";
import { AngleFigure } from "./local-sky-coordinate-diagrams";

export function DeclinationDiagram({ degrees }: { degrees: number }) {
  const d = declinationDiagram(degrees);
  return (
    <AngleFigure
      title="Declination"
      value={deg1(degrees)}
      viewBox={d.viewBox}
      origin={d.centre}
      moon={d.moon}
      arc={d.angleArcPath}
      caption={`${d.equatorLabel}. Positive means north, negative means south.`}
    >
      <circle
        cx={d.centre.x}
        cy={d.centre.y}
        r={d.radius}
        stroke="currentColor"
        opacity="0.45"
        fill="none"
      />
      <path
        d={`M${d.equator.start.x} ${d.centre.y} H${d.equator.end.x}`}
        stroke="var(--color-green, #7dcfb3)"
        strokeWidth="2"
      />
      <text x="176" y="15">
        N
      </text>
      <text x="176" y="149">
        S
      </text>
    </AngleFigure>
  );
}
