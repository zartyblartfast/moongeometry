import { useLayoutEffect, useRef, useState } from "react";
const two = (n: number) => String(n).padStart(2, "0");
export function SolarTimeDialog({
  initial,
  close,
  apply,
}: {
  initial: string;
  close: () => void;
  apply: (time: string) => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [values, setValues] = useState(() => initial.split(":"));
  useLayoutEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  const valid = (i: number) =>
    /^\d{1,2}$/.test(values[i]) && Number(values[i]) < (i ? 60 : 24);
  function update(i: number, value: string) {
    setValues((old) => old.map((v, j) => (j === i ? value : v)));
  }
  return (
    <dialog
      ref={ref}
      aria-labelledby="solar-time-heading"
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      className="m-auto max-h-[94dvh] w-[min(23rem,94vw)] overflow-auto rounded-xl border border-line bg-surface p-3 text-fg backdrop:bg-black/65"
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (valid(0) && valid(1))
            apply(values.map((v) => two(Number(v))).join(":"));
        }}
      >
        <div className="mb-3 flex flex-wrap items-baseline justify-between gap-x-2">
          <h2 id="solar-time-heading" className="font-semibold">
            Mean solar time
          </h2>
          <span className="text-xs text-muted">24-hour clock</span>
        </div>
        <div className="grid grid-cols-2 gap-3">
          {["Hours", "Minutes"].map((name, i) => {
            const limit = i ? 60 : 24;
            function step(delta: number) {
              update(
                i,
                two(
                  ((valid(i) ? Number(values[i]) : 0) + delta + limit) % limit,
                ),
              );
            }
            const arrow =
              "min-h-11 rounded-lg bg-surface-2 text-xl text-gold active:bg-line";
            return (
              <div key={name} className="text-center">
                <label className="text-sm" htmlFor={"solar-" + i}>
                  {name}
                </label>
                <div className="mt-1 grid grid-cols-[1fr_1.2fr_1fr] gap-0.5">
                  <button
                    type="button"
                    aria-label={"Decrease " + name.toLowerCase()}
                    onClick={() => step(-1)}
                    className={arrow}
                  >
                    −
                  </button>
                  <input
                    id={"solar-" + i}
                    inputMode="numeric"
                    autoComplete="off"
                    maxLength={2}
                    aria-invalid={!valid(i)}
                    value={values[i]}
                    onFocus={(e) => e.currentTarget.select()}
                    onChange={(e) =>
                      update(i, e.target.value.replace(/\D/g, ""))
                    }
                    onBlur={() => {
                      if (valid(i)) update(i, two(Number(values[i])));
                    }}
                    className="w-full min-w-0 rounded-md bg-bg text-center text-xl font-semibold tabular-nums focus:outline-gold"
                  />
                  <button
                    type="button"
                    aria-label={"Increase " + name.toLowerCase()}
                    onClick={() => step(1)}
                    className={arrow}
                  >
                    +
                  </button>
                </div>
                <div
                  className={
                    "mt-1 text-xs " + (valid(i) ? "text-muted" : "text-gold")
                  }
                >
                  00–{limit - 1}
                </div>
              </div>
            );
          })}
        </div>
        <div className="mt-3 grid grid-cols-2 gap-3 text-sm font-semibold">
          <button
            type="button"
            className="min-h-11 rounded-lg bg-surface-2"
            onClick={close}
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={!valid(0) || !valid(1)}
            className="min-h-11 rounded-lg bg-gold text-bg disabled:opacity-40"
          >
            Set time
          </button>
        </div>
      </form>
    </dialog>
  );
}
