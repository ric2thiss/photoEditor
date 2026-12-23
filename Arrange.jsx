import React from "react";
import {
  AlignHorizontalJustifyStart,
  AlignHorizontalJustifyCenter,
  AlignHorizontalJustifyEnd,
  AlignVerticalJustifyStart,
  AlignVerticalJustifyCenter,
  AlignVerticalJustifyEnd,
  AlignHorizontalSpaceBetween,
  AlignVerticalSpaceBetween,
} from "lucide-react";

const actions = [
  ["Align left", AlignHorizontalJustifyStart, "x", 0],
  ["Align horizontal centers", AlignHorizontalJustifyCenter, "x", 0.5],
  ["Align right", AlignHorizontalJustifyEnd, "x", 1],
  ["Align top", AlignVerticalJustifyStart, "y", 0],
  ["Align vertical centers", AlignVerticalJustifyCenter, "y", 0.5],
  ["Align bottom", AlignVerticalJustifyEnd, "y", 1],
];
export function Arrange({ count, apply }) {
  return (
    <div className="arrange">
      <div>
        Align selection <span>{count} selected</span>
      </div>
      <div role="group" aria-label="Align selection">
        {actions.map(([name, Icon, axis, fraction]) => (
          <button
            key={name}
            aria-label={name}
            title={name}
            onClick={() => apply(axis, fraction)}
          >
            <Icon />
          </button>
        ))}
      </div>
      <div>Space evenly</div>
      <div role="group" aria-label="Space evenly">
        {[
          ["Horizontal", AlignHorizontalSpaceBetween, "x"],
          ["Vertical", AlignVerticalSpaceBetween, "y"],
        ].map(([name, Icon, axis]) => (
          <button
            key={axis}
            disabled={count < 3}
            aria-label={"Space evenly " + name.toLowerCase() + "ly"}
            title={
              count < 3
                ? "Select at least three objects"
                : "Equal gaps between objects"
            }
            onClick={() => apply(axis)}
          >
            <Icon />
            {name}
          </button>
        ))}
      </div>
      {count < 3 && <small>Select at least 3 objects.</small>}
    </div>
  );
}
const axes = { x: ["left", "width"], y: ["top", "height"] };
export function arrange(items, axis, fraction, limit) {
  const [pos, size] = axes[axis];
  const boxes = items.map((item) => {
    item.setCoords();
    const rect = item.getBoundingRect();
    return { item, start: rect[pos], length: rect[size] };
  });
  const min = Math.min(...boxes.map((b) => b.start));
  const max = Math.max(...boxes.map((b) => b.start + b.length));
  let changed = false;
  const move = (b, delta) => {
    if (Math.abs(delta) < 1e-7) return;
    changed = true;
    b.item.set(pos, b.item[pos] + delta);
    b.item.setCoords();
  };
  if (fraction !== undefined) {
    for (const b of boxes)
      move(b, min + fraction * (max - min - b.length) - b.start);
    return changed;
  }
  boxes.sort((a, b) => a.start + a.length / 2 - b.start - b.length / 2);
  const total = boxes.reduce((sum, b) => sum + b.length, 0);
  // Expand stacked selections when there is room on the page for separate objects.
  const span =
    total > max - min
      ? Math.max(
          max - min,
          Math.min(limit, total + limit * 0.025 * (boxes.length - 1)),
        )
      : max - min;
  const gap = (span - total) / (boxes.length - 1);
  let cursor =
    span === max - min
      ? min
      : Math.max(0, Math.min(limit - span, (min + max - span) / 2));
  for (const b of boxes) {
    move(b, cursor - b.start);
    cursor += b.length + gap;
  }
  return changed;
}

function nearest(axis, rect, others, limit, radius) {
  const [pos, size] = axes[axis];
  const start = rect[pos],
    middle = start + rect[size] / 2,
    end = start + rect[size];
  let best;
  function consider(from, to) {
    const delta = to - from;
    if (
      Math.abs(delta) <= radius &&
      (!best || Math.abs(delta) < Math.abs(best.delta))
    )
      best = { delta, at: to };
  }
  consider(middle, limit / 2);
  if (best) return best;
  consider(start, 0);
  consider(end, limit);
  for (const other of others) {
    const a = other[pos],
      b = a + other[size];
    consider(middle, (a + b) / 2);
    for (const edge of [a, b]) {
      consider(start, edge);
      consider(end, edge);
    }
  }
  return best;
}

// DOM guides stay one screen pixel wide and never enter exports or history.
export function installSnapping(canvas, overlay, getZoom) {
  const clear = () => {
    for (const line of overlay.children) line.hidden = true;
  };
  canvas.on("object:moving", ({ target, e }) => {
    clear();
    if (e.altKey) return;
    target.setCoords();
    const rect = target.getBoundingRect();
    const moving = new Set(canvas.getActiveObjects());
    const others = canvas
      .getObjects()
      .filter(
        (o) =>
          o !== target &&
          !moving.has(o) &&
          o.visible &&
          o.opacity > 0 &&
          !o.backdrop,
      )
      .map((o) => o.getBoundingRect());
    for (const [index, axis] of ["x", "y"].entries()) {
      const [pos, size] = axes[axis];
      const match = nearest(axis, rect, others, canvas[size], 5 / getZoom());
      if (!match) continue;
      target.set(pos, target[pos] + match.delta);
      const line = overlay.children[index];
      line.style[pos] = (100 * match.at) / canvas[size] + "%";
      line.hidden = false;
    }
    target.setCoords();
  });
  for (const event of [
    "mouse:up",
    "object:modified",
    "selection:cleared",
    "canvas:cleared",
  ])
    canvas.on(event, clear);
  window.addEventListener("blur", clear);
}
