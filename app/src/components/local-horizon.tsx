import { useEffect, useRef, useState, useMemo, useLayoutEffect } from "react";
import { useMoon } from "@/lib/store";
import { formatClock } from "@/lib/astro";
import {
  directions,
  daySampler,
  anniversary,
  phaseOfDay,
  type Body,
} from "@/lib/horizon";
import { drawHorizon, type View } from "./horizon-canvas";
const minZoom = 0.65,
  maxZoom = 3;
const scaled = (value: number) => Math.max(minZoom, Math.min(maxZoom, value));
const home: View = { mode: "ob", yaw: 0, tilt: 28 };
type Playback = "day" | "year";
const control =
  "min-h-8 rounded-lg px-2 py-1 text-xs font-semibold text-fg hover:bg-line aria-pressed:bg-gold/15 aria-pressed:text-gold disabled:opacity-50";
export function LocalHorizon({
  sky,
  midnight,
  editingTime,
}: {
  editingTime: boolean;
  sky: Parameters<typeof directions>[0];
  midnight: number;
}) {
  const { instant, orbit, playing, lat, lon } = useMoon();
  const split = instant !== orbit || playing === "slide";
  const [view, setView] = useState(home),
    [active, select] = useState<Body>("moon"),
    [dome, setDome] = useState(true),
    [paths, setPaths] = useState(true);
  const [pinned, pin] = useState(""),
    [hover, highlight] = useState("");
  const key = hover || pinned;
  const canvas = useRef<HTMLCanvasElement>(null),
    dialog = useRef<HTMLDialogElement>(null);
  const [zoom, setZoom] = useState(1);
  const pointers = useRef(
    new Map<number, { x: number; y: number; moved: boolean }>(),
  );
  useEffect(() => {
    const c = canvas.current!;
    function wheel(e: WheelEvent) {
      if (e.ctrlKey || e.metaKey || !e.deltaY) return;
      e.preventDefault();
      const pixels =
        e.deltaY *
        (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? c.clientHeight : 1);
      const factor = Math.exp(-Math.max(-200, Math.min(200, pixels)) * 0.0016);
      setZoom((z) => scaled(z * factor));
    }
    c.addEventListener("wheel", wheel, { passive: false });
    return () => c.removeEventListener("wheel", wheel);
  }, []);
  const [running, play] = useState<Playback | null>(null),
    [trail, trace] = useState<Playback | null>(null);
  const end = useRef(0),
    expected = useRef(instant);
  const data = useMemo(() => directions(sky), [sky]);
  const sampler = useMemo(
    () => daySampler(midnight, lat, lon),
    [midnight, lat, lon],
  );
  const until =
    trail === "year"
      ? 1440
      : Math.max(0, Math.min(1440, (instant - midnight) / 60000));
  const trails = useMemo(
    () =>
      dome && paths && trail && !split
        ? { moon: sampler("moon", until), sun: sampler("sun", until) }
        : null,
    [dome, paths, trail, split, until, sampler],
  );
  useLayoutEffect(() => {
    const c = canvas.current!;
    const render = () =>
      drawHorizon(c, {
        ...view,
        latitude: lat,
        active,
        key,
        data,
        showDome: dome,
        trails,
        zoom,
      });
    render();
    const resize = new ResizeObserver(render);
    resize.observe(c);
    return () => resize.disconnect();
  }, [view, active, key, data, dome, trails, zoom, lat]);
  // External clock changes (including Slide the Moon) must win over playback.
  useEffect(
    () =>
      useMoon.subscribe((s, prev) => {
        if (
          s.instant !== expected.current ||
          s.lat !== prev.lat ||
          s.lon !== prev.lon ||
          s.playing !== "none"
        ) {
          play(null);
          end.current = 0;
          trace((t) => (t ? "day" : null));
          expected.current = s.instant;
        }
      }),
    [],
  );
  function toggle(which: Playback) {
    if (running === which) {
      play(null);
      return;
    }
    useMoon.getState().setPlaying("none");
    expected.current = instant;
    if (which === "year" && end.current <= instant)
      end.current = anniversary(instant, lon);
    if (which === "day") end.current = 0;
    trace(which);
    play(which);
  }
  useEffect(() => {
    if (!running || editingTime) return;
    const timer = setInterval(
      () => {
        const state = useMoon.getState();
        if (
          state.playing !== "none" ||
          state.instant !== expected.current ||
          state.orbit !== state.instant ||
          state.lat !== lat ||
          state.lon !== lon
        )
          return;
        const next = state.instant + (running === "year" ? 86400000 : 120000);
        if (new Date(next + lon * 240000).getUTCFullYear() > 2199) {
          play(null);
          return;
        }
        expected.current = next;
        state.setInstant(next);
        if (running === "year" && next >= end.current) {
          clearInterval(timer);
          play(null);
        }
      },
      running === "year" ? 160 : 90,
    );
    return () => clearInterval(timer);
  }, [running, lat, lon, editingTime]);
  function turn(dx: number, dy: number) {
    setView((v) => ({
      mode: "free",
      yaw:
        (v.mode === "side"
          ? data.find((d) => d.id === active)!.a - 90
          : v.mode === "topview"
            ? 0
            : v.yaw) - dx,
      tilt: Math.max(
        1,
        Math.min(
          90,
          (v.mode === "side" ? 0 : v.mode === "topview" ? 90 : v.tilt) + dy,
        ),
      ),
    }));
  }
  return (
    <div
      data-local-horizon
      className="min-w-0 rounded-xl bg-[#0c1626] p-1 text-xs text-fg"
    >
      <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-1">
        <div className="flex flex-wrap items-center justify-center">
          {(["ob", "topview", "side"] as const).map((mode, i) => (
            <button
              type="button"
              key={mode}
              className={control}
              aria-pressed={mode === view.mode}
              onClick={() => {
                setView({ ...home, mode });
                pin("");
                highlight("");
              }}
            >
              {["Oblique", "Above", "Side"][i]}
            </button>
          ))}
          <button
            type="button"
            className={control}
            aria-pressed={dome}
            onClick={() => setDome(!dome)}
          >
            Sky Grid
          </button>
          {dome && (
            <button
              type="button"
              className={control}
              aria-pressed={paths}
              disabled={split}
              onClick={() => setPaths(!paths)}
            >
              Paths
            </button>
          )}
          <button
            type="button"
            aria-label="About Sun and Moon paths"
            className={control}
            onClick={() => {
              play(null);
              dialog.current?.showModal();
            }}
          >
            ⓘ
          </button>
        </div>
        {split ? (
          <p className="p-2 text-muted">
            Set the time again to restore observed playback and paths.
          </p>
        ) : (
          <div
            role="group"
            aria-label="Playback and reset"
            className="flex flex-wrap items-center justify-center rounded-lg bg-white/5"
          >
            <button
              type="button"
              className={control + " min-w-[5.25rem]"}
              aria-pressed={running === "day"}
              onClick={() => toggle("day")}
            >
              {running === "day" ? "Pause time" : "Play time"}
            </button>
            <button
              type="button"
              className={control + " min-w-[7.5rem]"}
              aria-pressed={running === "year"}
              onClick={() => toggle("year")}
            >
              {running === "year"
                ? "Pause year"
                : trail === "year" && end.current > instant
                  ? "Resume year"
                  : "Year · same time"}
            </button>
            <button
              type="button"
              className={control}
              onClick={() => {
                play(null);
                trace(null);
                end.current = 0;
                setZoom(1);
                setView(home);
                select("moon");
                pin("");
                highlight("");
              }}
            >
              Reset view
            </button>
          </div>
        )}
      </div>
      <div className="relative">
        <canvas
          ref={canvas}
          aria-label="Local horizon. Drag or use arrow keys to rotate. Use plus and minus to zoom, zero to reset. Escape clears a highlighted angle."
          tabIndex={0}
          className="block w-full touch-none cursor-grab active:cursor-grabbing"
          style={{
            height: "min(100vw, clamp(325px, calc(100svh - 350px), 820px))",
          }}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            const points = pointers.current;
            points.set(e.pointerId, {
              x: e.clientX,
              y: e.clientY,
              moved: false,
            });
            if (points.size > 1)
              points.forEach((pt) => {
                pt.moved = true;
              });
          }}
          onPointerMove={(e) => {
            const points = pointers.current,
              d = points.get(e.pointerId);
            if (!d) return;
            const x = e.clientX,
              y = e.clientY,
              dx = x - d.x,
              dy = y - d.y;
            if (points.size === 2) {
              const other = Array.from(points.values()).find((pt) => pt !== d)!;
              const before = Math.hypot(d.x - other.x, d.y - other.y),
                after = Math.hypot(x - other.x, y - other.y);
              if (before > 8 && after > 8)
                setZoom((z) => scaled((z * after) / before));
            } else if (points.size === 1) {
              if (!d.moved && Math.hypot(dx, dy) < 4) return;
              turn(dx * 0.45, dy * 0.35);
            }
            points.set(e.pointerId, { x, y, moved: true });
          }}
          onPointerUp={(e) => {
            const points = pointers.current;
            if (points.get(e.pointerId)?.moved === false) {
              pin("");
              highlight("");
            }
            points.delete(e.pointerId);
          }}
          onPointerCancel={(e) => {
            pointers.current.delete(e.pointerId);
          }}
          onLostPointerCapture={(e) => {
            pointers.current.delete(e.pointerId);
          }}
          onKeyDown={(e) => {
            if (
              !e.ctrlKey &&
              !e.metaKey &&
              ["+", "=", "-", "0"].includes(e.key)
            ) {
              e.preventDefault();
              const k = e.key;
              setZoom((z) =>
                k === "0" ? 1 : scaled(z * (k === "-" ? 1 / 1.2 : 1.2)),
              );
              return;
            }
            if (e.key === "Escape") {
              pin("");
              highlight("");
            }
            if (e.key.startsWith("Arrow")) {
              e.preventDefault();
              turn(
                e.key === "ArrowLeft" ? -5 : e.key === "ArrowRight" ? 5 : 0,
                e.key === "ArrowUp" ? 5 : e.key === "ArrowDown" ? -5 : 0,
              );
            }
          }}
        />
      </div>
      <div className="text-center text-muted">
        {dome ? phaseOfDay(data[1].geo) + " · " : ""}
        {key
          ? key.endsWith("alt")
            ? "Altitude from the horizon"
            : "Azimuth clockwise from north"
          : trails
            ? trail === "year"
              ? "Full daily paths"
              : "Paths since midnight"
            : "Drag to rotate · Scroll or pinch to zoom"}
      </div>
      {trail === "year" && !split && (
        <p className="pb-1 text-center text-muted">
          Fixed at {formatClock(instant, lon)} mean solar time · One day per
          step
        </p>
      )}
      <div className="my-1 grid grid-cols-2 gap-1">
        {data.map((b) => (
          <div
            key={b.id}
            className="rounded-lg bg-white/5 p-1 text-center"
            style={{ color: b.col }}
          >
            <button
              type="button"
              className="w-full py-1 font-semibold"
              aria-pressed={active === b.id}
              onClick={() => {
                select(b.id);
                pin("");
              }}
            >
              {b.name} · {b.h < 0 ? "Below" : b.h > 0 ? "Above" : "On"} horizon
            </button>
            <div className="grid grid-cols-2">
              {["alt", "az"].map((kind) => {
                const id = b.id + kind,
                  alt = kind === "alt",
                  badView = alt
                    ? view.mode === "topview" ||
                      (view.mode === "free" && view.tilt > 84)
                    : view.mode === "side" ||
                      (view.mode === "free" && view.tilt < 7);
                return (
                  <button
                    type="button"
                    key={kind}
                    aria-pressed={pinned === id}
                    className={
                      "rounded py-1 " + (key === id ? "bg-white/15" : "")
                    }
                    onPointerEnter={(e) => {
                      if (!badView && e.pointerType === "mouse") highlight(id);
                    }}
                    onPointerLeave={() => highlight("")}
                    onClick={() => {
                      highlight("");
                      pin(pinned === id ? "" : id);
                      select(b.id);
                      if (badView) setView(home);
                    }}
                  >
                    {alt ? "Altitude" : "Azimuth"}
                    <strong className="block text-sm tabular-nums">
                      {alt
                        ? (b.h < 0 ? "−" : "+") + Math.abs(b.h).toFixed(1) + "°"
                        : Math.abs(b.h) > 89.99999
                          ? "—"
                          : b.a.toFixed(1) + "°"}
                    </strong>
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>
      <dialog
        ref={dialog}
        aria-label="Reading the local horizon"
        className="m-auto max-h-[85dvh] w-[min(92vw,28rem)] space-y-3 overflow-auto rounded-xl bg-surface p-5 text-sm text-fg backdrop:bg-black/70"
      >
        <button
          className={control + " float-right"}
          type="button"
          onClick={() => dialog.current?.close()}
        >
          Close
        </button>
        <h3 className="text-lg font-semibold">Reading the local horizon</h3>
        <p>
          The disc is your local level plane, not Earth’s surface. Imagine a
          celestial sphere centred on you. The markers show directions on that
          sphere, not physical sizes or distances. The Sun is much farther away
          than the Moon.
        </p>
        <p>
          <strong>Earth’s rotational direction.</strong> Earth spins eastward,
          making the sky appear to sweep westward during the day. The arrow
          shows only the part of Earth’s rotation about your local vertical,
          viewed from above. It points counterclockwise in the Northern
          Hemisphere and clockwise in the Southern Hemisphere. It does not
          predict the compass motion of either body.
        </p>
        <p>
          At the Equator, Earth’s axis lies in the horizontal plane, so there is
          no turn about the vertical. This is true at every season, even when
          the Sun passes overhead. The arrow shows direction, not speed.
        </p>
        <p>
          Turn clockwise from true north for azimuth, then look up or down from
          the horizon for altitude. Select a measurement to highlight it. Side
          view shows both bodies but measures only the selected one. Select Moon
          or Sun below the diagram to switch. The other marker shows height
          above or below the horizon, but its angle on screen can be misleading
          because it is projected from a different direction. Below-horizon
          markers fade but remain visible.
        </p>
        <p>
          Play time advances the clock two minutes at a time. Year · same time
          takes one snapshot per day at the same mean solar time. This skips the
          daily sweep, revealing seasonal changes and the Moon’s changing
          direction.
        </p>
        <p>
          With Sky Grid and Paths enabled, dots trace apparent centres above a
          level horizon since mean solar midnight, or the entire day in annual
          playback. Terrain is not included.
        </p>
        <p>
          Sky colours illustrate sky brightness. Daylight ends near −0.83°
          geometric solar altitude. Civil, nautical and astronomical twilight
          end at −6°, −12° and −18°. The readouts include standard refraction.
        </p>
        {[
          [
            "OpenStax · The Sky Above",
            "https://openstax.org/books/astronomy/pages/2-1-the-sky-above",
          ],
          [
            "USNO · Altitude and azimuth",
            "https://aa.usno.navy.mil/faq/alt_az",
          ],
          ["USNO · Twilight", "https://aa.usno.navy.mil/faq/RST_defs"],
        ].map(([title, url]) => (
          <a
            key={url}
            className="block text-gold underline"
            target="_blank"
            rel="noreferrer"
            href={url}
          >
            {title} ↗
          </a>
        ))}
      </dialog>
    </div>
  );
}
