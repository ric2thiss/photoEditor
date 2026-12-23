import React, { useLayoutEffect, useRef, useState } from "react";
import { Eye, EyeOff, Lock, Unlock, Trash2, Plus } from "lucide-react";

export function readGuides(doc) {
  if (!Array.isArray(doc.guides)) return [];
  return doc.guides
    .filter(
      (g) =>
        g &&
        ["x", "y"].includes(g.axis) &&
        Number.isFinite(g.at) &&
        g.at >= 0 &&
        g.at <= (g.axis === "x" ? doc.W : doc.H),
    )
    .map(({ axis, at, locked, hidden }) => ({
      axis,
      at,
      locked: !!locked,
      hidden: !!hidden,
    }));
}
function Ruler({ horizontal, origin, scale, length, start }) {
  const rough = 64 / scale;
  const base = 10 ** Math.floor(Math.log10(rough));
  const major = base * [1, 2, 5, 10].find((n) => n * base >= rough);
  const step = major / 10;
  const ticks = [];
  for (
    let i = Math.ceil(-origin / (step * scale));
    i * step * scale + origin < length;
    i++
  ) {
    const pos = origin + i * step * scale;
    const majorTick = i % 10 === 0;
    const h = majorTick ? 10 : i % 5 === 0 ? 7 : 4;
    ticks.push(
      <g
        key={i}
        transform={
          horizontal ? "translate(" + pos + " 0)" : "translate(0 " + pos + ")"
        }
      >
        <path
          d={horizontal ? "M0 24v-" + h : "M24 0h-" + h}
          stroke="currentColor"
          opacity={majorTick ? 1 : 0.55}
        />
        {majorTick && (
          <text
            x={horizontal ? 3 : 0}
            y={horizontal ? 11 : 0}
            transform={horizontal ? undefined : "translate(10 -3) rotate(-90)"}
            fill="currentColor"
          >
            {Math.round(i * step)}
          </text>
        )}
      </g>,
    );
  }
  return (
    <div
      className={"pixelRuler " + (horizontal ? "topRule" : "leftRule")}
      title={
        "Drag to create a " +
        (horizontal ? "horizontal" : "vertical") +
        " guide"
      }
      onPointerDown={(e) => start(e, horizontal ? "y" : "x", -1)}
    >
      <svg width="100%" height="100%">
        {ticks}
      </svg>
    </div>
  );
}

export function GuideOverlay({
  rulers,
  guides,
  change,
  w,
  h,
  disabled,
  manage,
}) {
  const root = useRef(null),
    drag = useRef(null);
  const [preview, setPreview] = useState(null);
  const [box, setBox] = useState(null);
  useLayoutEffect(() => {
    const view = root.current.parentElement.querySelector(".view");
    const board = view.querySelector(".board");
    const measure = () => {
      const v = view.getBoundingClientRect(),
        b = board.getBoundingClientRect();
      if (!b.width || !b.height) return;
      setBox({
        x: b.left - v.left,
        y: b.top - v.top,
        width: b.width,
        height: b.height,
        vw: view.clientWidth,
        vh: view.clientHeight,
      });
    };
    const observer = new ResizeObserver(measure);
    observer.observe(board);
    observer.observe(view);
    view.addEventListener("scroll", measure);
    measure();
    return () => {
      observer.disconnect();
      view.removeEventListener("scroll", measure);
    };
  }, [rulers, w, h]);
  useLayoutEffect(() => {
    function cancel() {
      drag.current = null;
      setPreview(null);
    }
    function escape(e) {
      if (e.key === "Escape") cancel();
    }
    cancel();
    window.addEventListener("keydown", escape);
    window.addEventListener("blur", cancel);
    return () => {
      window.removeEventListener("keydown", escape);
      window.removeEventListener("blur", cancel);
    };
  }, [guides, rulers]);
  function start(e, axis, index) {
    if (e.button !== 0 || drag.current) return;
    e.preventDefault();
    root.current.setPointerCapture(e.pointerId);
    drag.current = {
      axis,
      index,
      pointer: e.pointerId,
      start: axis === "x" ? e.clientX : e.clientY,
    };
  }
  function position(e) {
    const current = drag.current;
    if (!current || current.pointer !== e.pointerId) return;
    const { axis, index } = current;
    const b = root.current.parentElement
      .querySelector(".board")
      .getBoundingClientRect();
    const at = Math.round(
      axis === "x"
        ? ((e.clientX - b.left) * w) / b.width
        : ((e.clientY - b.top) * h) / b.height,
    );
    return { axis, index, at, out: at < 0 || at > (axis === "x" ? w : h) };
  }
  function finish(e) {
    const result = position(e);
    if (!result) return;
    const moved = Math.abs(
      (result.axis === "x" ? e.clientX : e.clientY) - drag.current.start,
    );
    drag.current = null;
    setPreview(null);
    if (moved < 2) return;
    const { axis, index, at, out } = result;
    if (out) {
      if (index >= 0) change(guides.filter((_, i) => i !== index));
      return;
    }
    if (guides.some((g) => g.axis === axis && g.at === at)) return;
    change(
      index < 0
        ? [...guides, { axis, at }]
        : guides.map((g, i) => (i === index ? { ...g, at } : g)),
    );
  }
  const lines = preview && preview.index === -1 ? [...guides, preview] : guides;
  return (
    <div
      ref={root}
      className="guideOverlay"
      onPointerMove={(e) => {
        if (drag.current) setPreview(position(e));
      }}
      onPointerUp={finish}
      onLostPointerCapture={() => {
        drag.current = null;
        setPreview(null);
      }}
    >
      {box && rulers && (
        <>
          <button
            className="rulerCorner"
            title="Manage page guides"
            aria-label="Manage page guides"
            onClick={manage}
          >
            px
          </button>
          <Ruler
            horizontal
            origin={box.x}
            scale={box.width / w}
            length={box.vw}
            start={start}
          />
          <Ruler
            origin={box.y}
            scale={box.height / h}
            length={box.vh}
            start={start}
          />
        </>
      )}
      {box && (
        <div className="guideWindow" style={{ width: box.vw, height: box.vh }}>
          {lines.map((g, i) => {
            if (g.hidden) return null;
            const live = preview && (preview.index === i || g === preview);
            const at = live ? preview.at : g.at;
            const vertical = g.axis === "x";
            const style = vertical
              ? {
                  left: box.x + (at * box.width) / w,
                  top: box.y,
                  height: box.height,
                }
              : {
                  top: box.y + (at * box.height) / h,
                  left: box.x,
                  width: box.width,
                };
            return (
              <div
                key={i}
                className={"pageGuide " + g.axis + (live ? " dragging" : "")}
                style={{
                  ...style,
                  pointerEvents: g.locked || disabled ? "none" : "auto",
                }}
                onPointerDown={(e) => start(e, g.axis, i)}
                title="Drag to reposition or drag off the canvas to remove"
              >
                <output>{at} px</output>
              </div>
            );
          })}
          {preview && preview.out && (
            <div className="offGuide">
              {preview.index < 0 ? "Drop on canvas" : "Release to remove"}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export function GuidePanel({ guides, change, rulers, toggle, w, h }) {
  const allLocked = guides.every((g) => g.locked),
    allHidden = guides.every((g) => g.hidden);
  const edit = (i, patch) =>
    change(guides.map((g, j) => (j === i ? { ...g, ...patch } : g)));
  function add(axis) {
    const limit = axis === "x" ? w : h;
    let at = Math.round(limit / 2);
    while (guides.some((g) => g.axis === axis && g.at === at) && at <= limit)
      at++;
    if (at <= limit) change([...guides, { axis, at }]);
  }
  return (
    <div className="guidePanel">
      <button className="outline wide" onClick={toggle}>
        {rulers ? "Hide rulers" : "Show rulers"}
      </button>
      <p>
        Drag from the top or left ruler. Drag a guide off the canvas to remove
        it. Hidden guides stop snapping. Locked guides still snap.
      </p>
      <div className="guideActions">
        <button onClick={() => add("x")}>
          <Plus />
          Vertical
        </button>
        <button onClick={() => add("y")}>
          <Plus />
          Horizontal
        </button>
      </div>
      {guides.length > 0 && (
        <>
          <div className="guideActions">
            <button
              onClick={() =>
                change(guides.map((g) => ({ ...g, hidden: !allHidden })))
              }
            >
              {allHidden ? "Show all" : "Hide all"}
            </button>
            <button
              onClick={() =>
                change(guides.map((g) => ({ ...g, locked: !allLocked })))
              }
            >
              {allLocked ? "Unlock all" : "Lock all"}
            </button>
          </div>
          {guides.map((g, i) => {
            const vertical = g.axis === "x",
              max = vertical ? w : h;
            const name =
              (vertical ? "vertical" : "horizontal") + " guide " + (i + 1);
            return (
              <div className="guideRow" key={i}>
                <label>
                  {vertical ? "X" : "Y"}
                  <input
                    type="number"
                    key={g.at}
                    min={0}
                    max={max}
                    step="any"
                    aria-label={"Position of " + name}
                    disabled={g.locked}
                    defaultValue={g.at}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") e.currentTarget.blur();
                    }}
                    onBlur={(e) => {
                      const n = e.target.valueAsNumber;
                      if (
                        Number.isFinite(n) &&
                        n >= 0 &&
                        n <= max &&
                        n !== g.at
                      )
                        edit(i, { at: n });
                      else e.target.value = g.at;
                    }}
                  />
                  px
                </label>
                <button
                  aria-label={(g.hidden ? "Show " : "Hide ") + name}
                  onClick={() => edit(i, { hidden: !g.hidden })}
                >
                  {g.hidden ? <EyeOff /> : <Eye />}
                </button>
                <button
                  aria-label={(g.locked ? "Unlock " : "Lock ") + name}
                  onClick={() => edit(i, { locked: !g.locked })}
                >
                  {g.locked ? <Lock /> : <Unlock />}
                </button>
                <button
                  disabled={g.locked}
                  aria-label={"Remove " + name}
                  onClick={() => change(guides.filter((_, j) => j !== i))}
                >
                  <Trash2 />
                </button>
              </div>
            );
          })}
          <button
            disabled={allLocked}
            className="outline wide"
            onClick={() => change(guides.filter((g) => g.locked))}
          >
            Remove unlocked guides
          </button>
        </>
      )}
    </div>
  );
}
