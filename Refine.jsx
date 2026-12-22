import React, { useLayoutEffect, useRef, useState, useEffect } from "react";
import { Eraser, Brush, Undo2, Redo2, Minus, Plus } from "lucide-react";
import { surface } from "./image";

// Work in source pixels. Only read the rectangle touched by the brush.
function segment(ctx, original, stroke, a, b) {
  const { radius, softness, restore } = stroke;
  const x = Math.max(0, Math.floor(Math.min(a.x, b.x) - radius)),
    y = Math.max(0, Math.floor(Math.min(a.y, b.y) - radius));
  const w =
      Math.min(ctx.canvas.width, Math.ceil(Math.max(a.x, b.x) + radius)) - x,
    h = Math.min(ctx.canvas.height, Math.ceil(Math.max(a.y, b.y) + radius)) - y;
  if (w <= 0 || h <= 0) return;
  const frame = ctx.getImageData(x, y, w, h),
    pixels = frame.data;
  const dx = b.x - a.x,
    dy = b.y - a.y,
    len = dx * dx + dy * dy || 1;
  for (let j = 0; j < h; j++)
    for (let i = 0; i < w; i++) {
      const px = x + i + 0.5 - a.x,
        py = y + j + 0.5 - a.y;
      const t = Math.min(1, Math.max(0, (px * dx + py * dy) / len));
      const distance = Math.sqrt((px - t * dx) ** 2 + (py - t * dy) ** 2);
      if (distance > radius) continue;
      const weight = Math.min(
        1,
        (radius - distance) / Math.max(0.5, (radius * softness) / 100),
      );
      const k = (j * w + i) * 4,
        src = ((y + j) * ctx.canvas.width + x + i) * 4;
      if (restore) {
        pixels[k] = original[src];
        pixels[k + 1] = original[src + 1];
        pixels[k + 2] = original[src + 2];
      }
      pixels[k + 3] +=
        ((restore ? original[src + 3] : 0) - pixels[k + 3]) * weight;
    }
  ctx.putImageData(frame, x, y);
}

import Background from "./Background";
export default function Refine({
  img,
  Slider,
  apply,
  cancel,
  background,
  load,
}) {
  const [choice, setChoice] = useState(background);
  const ref = useRef(),
    viewport = useRef(),
    ring = useRef(),
    data = useRef({ strokes: [], future: [] });
  const [restore, setRestore] = useState(false),
    [size, setSize] = useState(
      Math.max(6, Math.round(Math.min(img.width, img.height) / 25)),
    ),
    [soft, setSoft] = useState(25),
    [scale, setScale] = useState(1),
    [, render] = useState(0);
  const { width: w, height: h } = img.base;
  const state = data.current;
  const changed = choice !== background || state.strokes.length > 0;
  function fit() {
    const el = viewport.current;
    setScale(
      Math.min((el.clientWidth - 12) / w, (el.clientHeight - 12) / h, 1),
    );
  }
  useLayoutEffect(() => {
    const source = surface(w, h);
    source.drawImage(img.original?.base || img.base, 0, 0);
    state.original = source.getImageData(0, 0, w, h).data;
    state.ctx = ref.current.getContext("2d", { willReadFrequently: true });
    state.ctx.drawImage(img.base, 0, 0);
    fit();
  }, [img]);
  function history(redo) {
    const from = redo ? state.future : state.strokes,
      to = redo ? state.strokes : state.future;
    if (!from.length || state.active) return;
    to.push(from.pop());
    state.ctx.clearRect(0, 0, w, h);
    state.ctx.drawImage(img.base, 0, 0);
    for (const s of state.strokes)
      s.points.forEach((p, i) =>
        segment(state.ctx, state.original, s, s.points[i - 1] || p, p),
      );
    render((n) => n + 1);
  }
  useEffect(() => {
    const el = viewport.current;
    function wheel(e) {
      if (e.ctrlKey || e.metaKey) {
        e.preventDefault();
        zoom(e.deltaY < 0 ? 1.25 : 0.8, e.clientX, e.clientY);
      }
    }
    function key(e) {
      if (
        (e.ctrlKey || e.metaKey) &&
        ["z", "y"].includes(e.key.toLowerCase())
      ) {
        e.preventDefault();
        history(e.shiftKey || e.key === "y");
      }
    }
    el.addEventListener("wheel", wheel, { passive: false });
    window.addEventListener("keydown", key);
    return () => {
      el.removeEventListener("wheel", wheel);
      window.removeEventListener("keydown", key);
    };
  });
  function zoom(f, x, y) {
    const el = viewport.current,
      r = el.getBoundingClientRect(),
      b = ref.current.getBoundingClientRect();
    const u = x ?? r.left + r.width / 2,
      v = y ?? r.top + r.height / 2;
    const fx = (u - b.left) / b.width,
      fy = (v - b.top) / b.height;
    setScale((s) => Math.max(0.01, Math.min(16, s * f)));
    requestAnimationFrame(() => {
      if (!ref.current) return;
      const next = ref.current.getBoundingClientRect();
      el.scrollBy(
        next.left + fx * next.width - u,
        next.top + fy * next.height - v,
      );
    });
  }
  function draw(e) {
    const box = ref.current.getBoundingClientRect();
    const x = e.clientX - box.left,
      y = e.clientY - box.top;
    Object.assign(ring.current.style, {
      display: "block",
      left: x + "px",
      top: y + "px",
    });
    const s = state.active;
    if (!s || state.id !== e.pointerId) return;
    const p = { x: (x * w) / box.width, y: (y * h) / box.height };
    segment(state.ctx, state.original, s, s.points.at(-1) || p, p);
    s.points.push(p);
  }
  function start(e) {
    if (e.button !== 0 || state.active) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    state.id = e.pointerId;
    state.active = { points: [], radius: size / 2, softness: soft, restore };
    state.strokes.push(state.active);
    state.future = [];
    draw(e);
  }
  function end(e) {
    if (state.id === e.pointerId) {
      state.active = null;
      render((n) => n + 1);
    }
  }
  return (
    <>
      <div className="brushBar">
        <button
          className={!restore ? "active" : ""}
          onClick={() => setRestore(false)}
        >
          <Eraser />
          Erase
        </button>
        <button
          className={restore ? "active" : ""}
          onClick={() => setRestore(true)}
        >
          <Brush />
          Restore
        </button>
        <button
          title="Undo stroke"
          disabled={!state.strokes.length}
          onClick={() => history(false)}
        >
          <Undo2 />
        </button>
        <button
          title="Redo stroke"
          disabled={!state.future.length}
          onClick={() => history(true)}
        >
          <Redo2 />
        </button>
        <div className="push" />
        <button title="Zoom out" onClick={() => zoom(0.8)}>
          <Minus />
        </button>
        <button title="Fit preview" onClick={fit}>
          {Math.round(scale * 100)}%
        </button>
        <button title="Zoom in" onClick={() => zoom(1.25)}>
          <Plus />
        </button>
      </div>
      <Background value={choice} onChange={setChoice} load={load} />
      <div className="brushView" ref={viewport}>
        <div
          className="board"
          style={{
            width: w * scale,
            height: h * scale,
            overflow: "hidden",
            background:
              typeof choice === "string" && choice ? choice : undefined,
          }}
        >
          {choice?.srcData && (
            <img alt="" className="previewBackdrop" src={choice.srcData} />
          )}
          <canvas
            aria-label="Refine mask"
            width={w}
            height={h}
            ref={ref}
            onPointerDown={start}
            onPointerMove={draw}
            onLostPointerCapture={end}
            onPointerLeave={() => (ring.current.style.display = "none")}
          />
          <div
            className="brushRing"
            ref={ring}
            style={{ width: size * scale, height: size * scale }}
          />
        </div>
      </div>
      <div className="brushSettings">
        <Slider
          name="Brush size"
          min={1}
          max={Math.max(100, Math.ceil(Math.min(w, h) / 3))}
          value={size}
          onChange={setSize}
        />
        <Slider name="Softness" min={0} value={soft} onChange={setSoft} />
        <div className="brushBar">
          <button onClick={cancel}>{changed ? "Cancel" : "Done"}</button>
          <button
            className="solid"
            disabled={!changed}
            onClick={() =>
              apply(
                state.strokes.length ? ref.current.toDataURL() : null,
                choice === background ? undefined : choice,
              )
            }
          >
            Apply changes
          </button>
        </div>
      </div>
    </>
  );
}
