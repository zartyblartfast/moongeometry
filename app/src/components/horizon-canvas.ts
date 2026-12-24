import type { Body, Direction, directions } from "../lib/horizon";
export type View = {
  yaw: number;
  tilt: number;
  mode: "ob" | "topview" | "side" | "free";
};
type Options = View & {
  data: ReturnType<typeof directions>;
  zoom: number;
  latitude: number;
  key: string;
  active: Body;
  showDome: boolean;
  trails: Record<Body, Direction[][]> | null;
};
const rad = Math.PI / 180,
  light = "#9db3cd";
type Point = number[];
// Keep placement local to this canvas; store a compass bearing, not pixels,
// so the cue follows the disc as the camera moves.
const previousCue = new WeakMap<
  HTMLCanvasElement,
  { bearing: number; span: number; offset: number; mode: View["mode"] }
>();
export function drawHorizon(
  c: HTMLCanvasElement,
  {
    data,
    key,
    active,
    showDome,
    trails,
    yaw,
    tilt,
    mode,
    zoom,
    latitude,
  }: Options,
) {
  const ctx = c.getContext("2d")!;
  if (!ctx || c.clientWidth < 90 || c.clientHeight < 100) return;
  if (!data.length) return;
  const w = c.clientWidth,
    h = c.clientHeight,
    dpr = Math.min(3, devicePixelRatio || 1);
  if (c.width !== Math.round(w * dpr) || c.height !== Math.round(h * dpr)) {
    c.width = Math.round(w * dpr);
    c.height = Math.round(h * dpr);
  }
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, w, h);
  const chosen = data.find((b) =>
      key ? key.startsWith(b.id) : b.id === active,
    )!,
    side = mode === "side",
    above = mode === "topview",
    y = side ? chosen.a - 90 : above ? 0 : yaw,
    p = side ? 0 : above ? 90 : tilt,
    si = Math.sin(p * rad),
    co = Math.cos(p * rad),
    small = w < 490 || h < 295;
  const geo = data[1].geo;
  // Every projected unit direction lies inside this circle. Never reframe
  // on a moving body: at 100% even a marker at the nadir stays in view.
  const R = (Math.min(w - (small ? 48 : 62), h - 46) * zoom) / 2,
    cx = w / 2,
    cy = h / 2;
  const P = (a: number, r = 1, z = 0) => [
      cx + R * r * Math.sin((a - y) * rad),
      cy - R * (r * Math.cos((a - y) * rad) * si + z * co),
    ],
    O = P(0, 0);
  function path(
    pts: Point[],
    color: string,
    width = 1,
    dash: number[] = [],
    fill?: string,
  ) {
    ctx.beginPath();
    pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.lineWidth = width;
    ctx.setLineDash(dash);
    ctx.strokeStyle = color;
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill();
    }
    ctx.stroke();
    ctx.setLineDash([]);
  }
  function dot([x, y]: Point, r: number, col: string) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fillStyle = col;
    ctx.fill();
  }
  const sweep = (a: number, b: number, fn: (t: number) => Point) =>
    Array.from(
      { length: Math.max(3, Math.ceil(Math.abs(b - a) / 2) + 1) },
      (_, i) =>
        fn(a + ((b - a) * i) / Math.max(2, Math.ceil(Math.abs(b - a) / 2))),
    );
  const occupied: Point[] = [];
  function text(
    str: string,
    [x, y]: Point,
    col = light,
    size = 12,
    weight = 500,
    optional = false,
  ) {
    if (x < 0 || x > w || y < 0 || y > h) return false;
    ctx.font = `${weight} ${size}px Segoe UI, sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const d = ctx.measureText(str).width / 2 + 4;
    x = Math.max(d, Math.min(w - d, x));
    y = Math.max(size, Math.min(h - size, y));
    if (
      optional &&
      occupied.some(
        ([xx, yy, dd]) =>
          Math.abs(xx - x) < dd + d && Math.abs(yy - y) < size + 5,
      )
    )
      return false;
    occupied.push([x, y, d]);
    ctx.lineWidth = 4;
    ctx.strokeStyle = "#101a2a";
    ctx.strokeText(str, x, y);
    ctx.fillStyle = col;
    ctx.fillText(str, x, y);
    return true;
  }
  if (showDome) {
    // Orthographic silhouette: upper semicircle and the near half of the horizon ellipse.
    const mix = (a: number[], b: number[], t: number) =>
      a.map((v, i) => Math.round(v + (b[i] - v) * t));
    const stops: [number, number[], number[]][] = [
      [-90, [9, 16, 39], [30, 43, 82]],
      [-18, [9, 16, 39], [30, 43, 82]],
      [-12, [20, 32, 69], [79, 71, 128]],
      [-6, [35, 62, 111], [179, 104, 101]],
      [-0.833333, [44, 95, 149], [237, 160, 88]],
      [7, [40, 109, 176], [125, 192, 219]],
      [90, [48, 120, 193], [135, 205, 236]],
    ];
    const j = Math.max(
        1,
        stops.findIndex((v) => v[0] >= geo),
      ),
      l = stops[j - 1],
      u = stops[j],
      f = (geo - l[0]) / (u[0] - l[0]);
    const tint = (k: 1 | 2, opacity: number) =>
      `rgba(${mix(l[k], u[k], f).join(",")},${opacity})`;
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, R, Math.PI, 2 * Math.PI);
    ctx.ellipse(cx, cy, R, R * si, 0, 0, Math.PI);
    ctx.closePath();
    ctx.clip();
    const sky = ctx.createLinearGradient(cx, cy - R, cx, cy + R * si);
    sky.addColorStop(0, tint(1, 0.84));
    sky.addColorStop(0.87, tint(2, 0.52));
    sky.addColorStop(1, tint(2, 0.34));
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);
    const g = ctx.createRadialGradient(
      ...(P(data[1].a) as [number, number]),
      0,
      ...(P(data[1].a) as [number, number]),
      R * 0.74,
    );
    g.addColorStop(
      0,
      `rgba(255,175,98,${0.42 * Math.max(0, 1 - Math.abs(geo + 2) / 13)})`,
    );
    g.addColorStop(1, "#ffad6100");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    for (const a of [0, 90, 180, 270])
      path(
        sweep(0, 90, (t) => P(a, Math.cos(t * rad), Math.sin(t * rad))),
        "#c8e3fc33",
        1,
        [3, 6],
      );
    ctx.restore();
    path(
      sweep(0, 180, (t) => [
        cx + R * Math.cos(t * rad),
        cy - R * Math.sin(t * rad),
      ]),
      "#a8d3f599",
      1.3,
    );
  }
  if (!side) {
    const rim = sweep(0, 360, (a) => P(a));
    path(rim, "#68869e", 1.3, [], "#36587036");
    for (const r of [0.25, 0.5, 0.75, 0.94])
      path(
        sweep(0, 360, (a) => P(a, r)),
        "#789eb733",
      );
    for (let i = 0; i < 360; i += 2) {
      if (i % 30 === 0)
        path(
          [O, P(i, 0.94)],
          i % 90 ? "#7295af38" : "#91b4c588",
          1,
          i % 90 ? [3, 5] : [],
        );
      path(
        [P(i, i % 30 === 0 ? 0.91 : i % 10 === 0 ? 0.94 : 0.975), P(i)],
        i % 10 ? "#67859a99" : "#a6bdce",
        i % 30 === 0 ? 1.6 : 1,
      );
    }
    path(
      sweep(y + 90, y + 270, (a) => P(a)),
      "#8daaba",
      1.7,
    );
    if (p > 5)
      for (let i = 0; i < 360; i += 90) {
        const [x, v] = P(i),
          l = Math.hypot(x - cx, v - cy) || 1;
        text(
          "NESW"[i / 90],
          [x + (18 * (x - cx)) / l, v + (18 * (v - cy)) / l],
          i === 0 ? "#93e5d1" : "#cadcec",
          small ? 13 : 16,
          650,
          true,
        );
      }
    if (!small && p > 20)
      for (let i = 30; i < 360; i += 30)
        if (i % 90) text(i + "°", P(i, 0.838), "#99afc6", 11, 450, true);
  } else {
    path([P(y - 90), P(y + 90)], "#93b6ca", 2);
    text("Horizon · 0°", [cx - R * 0.72, cy + 17]);
    text("Above", [cx - R * 0.72, cy - 18], light, 11);
  }
  function paintTrails(
    segments: Direction[][],
    b: Options["data"][number],
    alpha: number,
  ) {
    ctx.save();
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    for (const part of segments) {
      const pts = part.map(({ a, h }) =>
        P(a, Math.cos(h * rad), Math.sin(h * rad)),
      );
      const dots = [0.05, c.clientWidth < 490 ? 5.4 : 6.5];
      ctx.globalAlpha = alpha * 0.55;
      path(pts, "#071329", 4, dots);
      ctx.globalAlpha = alpha;
      path(pts, b.col, 2.5, dots);
    }
    ctx.restore();
  }
  if (trails)
    for (const b of data)
      paintTrails(
        trails[b.id],
        b,
        b !== chosen && side ? 0.4 : key && b !== chosen ? 0.18 : 0.84,
      );
  if (!above && co > 0.28) {
    const Z = P(0, 0, showDome ? 1 : side ? 0.6 : 0.39);
    path([O, Z], "#68e4b2", 1.8, [5, 4]);
    text("Zenith", [Z[0], Z[1] - 12], "#9cb7cf", 11, 500, true);
  }
  // In Side, only the selected vertical plane preserves angles. The other
  // marker keeps its projected height, but its horizontal distance is foreshortened.
  if (side)
    for (const b of data)
      occupied.push([...P(b.a, Math.cos(b.h * rad), Math.sin(b.h * rad)), 9]);
  for (const b of [...data].sort((b) => (b === chosen ? 1 : -1))) {
    const { a, h: alt, col } = b,
      H = alt * rad,
      F = P(a, Math.cos(H)),
      B = P(a, Math.cos(H), Math.sin(H)),
      on = b === chosen,
      base = side ? (on ? 1 : 0.86) : key ? (on ? 1 : 0.18) : on ? 1 : 0.91;
    const strength = (kind: string) =>
      base * (on && key && !key.endsWith(kind) ? 0.21 : 1);
    if (!side) {
      ctx.globalAlpha = base;
      path([O, P(a)], col + "a0", 1.2, [4, 4]);
      dot(F, 2.7, col);
      if (p > 5 && Math.abs(alt) < 89.99999) {
        ctx.globalAlpha = strength("az");
        const r = b.id === "moon" ? 0.38 : 0.56;
        const pts = sweep(0, a, (q) => P(q, r));
        path(pts, col, key && on ? 3 : 1.8);
        const tip = pts.at(-1)!,
          tail = pts.at(-2)!,
          theta = Math.atan2(tip[1] - tail[1], tip[0] - tail[0]),
          len = small ? 7 : 10;
        if (a * rad * r * R > len) {
          const wing = (k: number) => [
            tip[0] - len * Math.cos(theta + k),
            tip[1] - len * Math.sin(theta + k),
          ];
          path([wing(0.42), tip, wing(-0.42)], col, 1, [], col);
        } else dot(tip, 2, col);
      }
    }
    if (!above) {
      ctx.globalAlpha = strength("alt");
      if (!side || on) {
        // Keep the angular marker inside the projected foot, even at steep altitudes.
        const radius = side ? 0.34 : Math.min(0.29, 0.79 * Math.cos(H));
        const arc = sweep(0, alt, (q) =>
          P(a, radius * Math.cos(q * rad), radius * Math.sin(q * rad)),
        );
        path(
          side ? [O, ...arc, O] : [O, F, B, O],
          "transparent",
          1,
          [],
          col + (key && on ? "53" : "28"),
        );
        path([O, side ? arc[0] : F], col + "aa", 1);
      }
      if (side && !on) ctx.globalAlpha *= 0.8;
      path([F, B], col, 1.7, [3, 4]);
      path([O, B], col, on ? 2.2 : 1.6, alt < 0 ? [7, 4] : []);
    }
    const depth = Math.min(1, Math.max(0, -alt / 15));
    const fade = depth * depth * (3 - 2 * depth);
    ctx.globalAlpha = base * (1 - 0.65 * fade);
    ctx.save();
    ctx.shadowBlur = (b.id === "sun" ? 20 : 10) * (1 - 0.9 * fade);
    ctx.shadowColor = col;
    // Keep a rim of the secondary colour if the projections coincide.
    if (
      side &&
      !on &&
      (Math.hypot(B[0] - cx, B[1] - cy) < 12 ||
        Math.hypot(
          B[0] - cx - R * Math.cos(chosen.h * rad),
          B[1] - cy + R * Math.sin(chosen.h * rad),
        ) < 14)
    ) {
      ctx.beginPath();
      ctx.arc(B[0], B[1], 11, 0, Math.PI * 2);
      ctx.strokeStyle = col;
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    dot(B, on ? 8 : 6, col);
    ctx.restore();
    if (!above && b.id === "moon") dot([B[0] - 2, B[1] - 2], 1.6, "#91a5bd");
    ctx.globalAlpha = base;
    if (B[0] < 0 || B[0] > w || B[1] < 0 || B[1] > h) {
      ctx.globalAlpha = 1;
      continue;
    }
    const title = b.name;
    for (const [dx, dy] of side
      ? [
          [0, alt < 0 ? 24 : -24],
          [-45, -18],
          [45, -18],
          [0, alt < 0 ? -25 : 25],
          [-42, 25],
          [42, 25],
          [0, 46],
          [0, -46],
        ]
      : [
          [(B[0] > cx ? 1 : -1) * (small ? 29 : 34), -15],
          [(B[0] > cx ? 1 : -1) * (small ? 29 : 34), -34],
          [0, -23],
          [0, 23],
          [0, -40],
        ])
      if (text(title, [B[0] + dx, B[1] + dy], col, small ? 12 : 14, 640, true))
        break;
    ctx.globalAlpha = 1;
  }
  dot(O, 7, "#0c1626");
  dot(O, 4, "#8ce7d0");
  if (!small) text("You", [cx, cy + 17], "#9debd6", 12, 550, true);
  // The local vertical component of Earth's angular velocity is Ω sin φ.
  // A ring seen edge-on has no visible handedness. Place the cue last so
  // the compass, moving bodies and their labels get priority.
  if (side || p <= 7) return;
  const ink = "#78dbc2",
    font = w < 330 ? 10 : small ? 11 : 12;
  const blocked = [
    ...occupied,
    ...data.map((b) => [
      ...P(b.a, Math.cos(b.h * rad), Math.sin(b.h * rad)),
      13,
    ]),
  ];
  function clear(x: number, v: number, dx: number, dy: number) {
    return (
      x >= dx &&
      x <= w - dx &&
      v >= dy &&
      v <= h - dy &&
      !blocked.some(
        ([bx, by, r]) =>
          Math.abs(x - bx) < dx + r && Math.abs(v - by) < dy + 13,
      )
    );
  }
  if (latitude === 0) {
    const note = "Equator · Axis along horizon";
    ctx.font = `500 ${font}px Segoe UI, sans-serif`;
    const half = ctx.measureText(note).width / 2 + 4;
    for (const [x, v] of [
      [cx, h - 14],
      [cx, 14],
      [w - half - 4, h - 14],
      [half + 4, h - 14],
      [cx, h - 40],
      [cx, 40],
      [cx, h - 64],
    ])
      if (clear(x, v, half, 11)) {
        text(note, [x, v], ink, font, 500);
        break;
      }
    return;
  }
  const label = "Earth’s rotational";
  ctx.font = `550 ${font}px Segoe UI, sans-serif`;
  const half = ctx.measureText(label).width / 2 + 5;
  // A transient obstruction must not cause a second jump when it clears.
  const last = previousCue.get(c);
  const prior = last?.mode === mode ? last : undefined;
  const ref = prior?.bearing ?? 135;
  const bearings = [
    135, 225, 45, 315, 150, 210, 120, 240, 30, 330, 60, 300, 20, 70, 110, 160,
    200, 250, 290, 340, 25, 65, 115, 155, 205, 245, 295, 335,
  ];
  const distance = (b: number) => Math.abs(((b - ref + 540) % 360) - 180);
  // Rank nearby bearings first. The side-change penalty exceeds the maximum
  // within-side cost (180 degrees plus 18 for a shortened arc).
  const choices = bearings
    .flatMap((bearing) =>
      [18, 12, 9].map((span) => ({
        bearing,
        span,
        cost:
          distance(bearing) +
          (18 - span) * 2 +
          (Math.sin((bearing - y) * rad) * Math.sin((ref - y) * rad) < 0
            ? 240
            : 0),
      })),
    )
    .sort((a, b) => a.cost - b.cost);
  const offsets = [
    [half * 0.64, 33],
    [half + 10, 12],
    [half * 0.35, 43],
    [0, 51],
    [half + 17, 28],
    [half + 27, 0],
    [0, 65],
    [half, 46],
    [half + 18, 55],
    [half + 32, 40],
  ];
  if (prior) choices.unshift({ ...prior, cost: 0 });
  for (const { span, bearing } of choices) {
    const step = Math.sign(latitude) * span;
    const arc = sweep(bearing + step, bearing - step, (a) => {
      const t = (a - y) * rad;
      return [cx + (R + 13) * Math.sin(t), cy - (R * si + 13) * Math.cos(t)];
    });
    if (!arc.every(([x, v]) => clear(x, v, 7, 6))) continue;
    const tip = arc.at(-1)!,
      tail = arc.at(-2)!;
    const angle = Math.atan2(tip[1] - tail[1], tip[0] - tail[0]);
    const wing = (delta: number) => [
      tip[0] - 9 * Math.cos(angle + delta),
      tip[1] - 9 * Math.sin(angle + delta),
    ];
    const [ax, ay] = arc[Math.floor(arc.length / 2)];
    const sx = Math.sign(ax - cx),
      sy = Math.sign(ay - cy);
    // Keep the entire upright label outside the projected ellipse and
    // away from the arrowhead, even when the camera is almost overhead.
    const order = offsets.map((_, i) => i);
    if (prior && prior.bearing === bearing) order.unshift(prior.offset);
    for (const offset of order) {
      const [dx, dy] = offsets[offset];
      const x = Math.max(half + 3, Math.min(w - half - 3, ax + sx * dx)),
        v = Math.max(21, Math.min(h - 21, ay + sy * dy));
      if (!clear(x, v, half, 19)) continue;
      if (
        Math.hypot(
          Math.max(0, Math.abs(x - cx) - half) / R,
          Math.max(0, Math.abs(v - cy) - 17) / (R * si),
        ) <= 1
      )
        continue;
      if (
        arc.some(([i, j]) => Math.abs(i - x) < half + 5 && Math.abs(j - v) < 23)
      )
        continue;
      previousCue.set(c, { bearing, span, offset, mode });
      path(arc, ink, 1.9);
      path([wing(0.44), tip, wing(-0.44)], ink, 1, [], ink);
      text(label, [x, v - 7], ink, font, 550);
      text("direction", [x, v + 7], ink, font, 550);
      return;
    }
  }
}
