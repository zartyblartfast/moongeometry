const toRad = (degrees: number) => (degrees * Math.PI) / 180;

const altitudeObserver = { x: 48, y: 105 } as const;
export function altitudeDiagram(altitudeDeg: number) {
  const altitudeRayLength = 72;
  const altitudeRad = toRad(altitudeDeg);
  const altitudeMoon = {
    x: altitudeObserver.x + altitudeRayLength * Math.cos(altitudeRad),
    y: altitudeObserver.y - altitudeRayLength * Math.sin(altitudeRad),
  } as const;
  const altitudeArcRadius = 31;
  const altitudeArcEnd = {
    x: altitudeObserver.x + altitudeArcRadius * Math.cos(altitudeRad),
    y: altitudeObserver.y - altitudeArcRadius * Math.sin(altitudeRad),
  } as const;

  return {
    viewBox: "12 20 165 170",
    observer: altitudeObserver,
    moon: altitudeMoon,
    altitudeDeg,
    horizontalEnd: { x: 225, y: altitudeObserver.y },
    zenithEnd: { x: altitudeObserver.x, y: 20 },
    visibleHorizonEnd: { x: 225, y: 120 },
    angleArcPath: `M ${altitudeObserver.x + altitudeArcRadius} ${altitudeObserver.y} A ${altitudeArcRadius} ${altitudeArcRadius} 0 0 ${altitudeDeg < 0 ? 1 : 0} ${altitudeArcEnd.x} ${altitudeArcEnd.y}`,
  } as const;
}
export function azimuthDiagram(azimuthDeg: number) {
  const azimuthCentre = { x: 130, y: 74 } as const;
  const azimuthRadius = 49;

  const azimuthRad = toRad(azimuthDeg);
  const directionRadius = 43;
  const azimuthMoonDirection = {
    x: azimuthCentre.x + directionRadius * Math.sin(azimuthRad),
    y: azimuthCentre.y - directionRadius * Math.cos(azimuthRad),
  } as const;
  const azimuthArcRadius = 24;
  const azimuthArcStart = {
    x: azimuthCentre.x,
    y: azimuthCentre.y - azimuthArcRadius,
  } as const;
  const azimuthArcEnd = {
    x: azimuthCentre.x + azimuthArcRadius * Math.sin(azimuthRad),
    y: azimuthCentre.y - azimuthArcRadius * Math.cos(azimuthRad),
  } as const;

  return {
    viewBox: "50 0 160 148",
    centre: azimuthCentre,
    radius: azimuthRadius,
    azimuthDeg,
    moonDirection: azimuthMoonDirection,
    angleArcPath: `M ${azimuthArcStart.x} ${azimuthArcStart.y} A ${azimuthArcRadius} ${azimuthArcRadius} 0 ${azimuthDeg > 180 ? 1 : 0} 1 ${azimuthArcEnd.x} ${azimuthArcEnd.y}`,
    cardinals: {
      north: "N · 0°",
      east: "E · 90°",
      south: "S · 180°",
      west: "W · 270°",
    },
  } as const;
}
