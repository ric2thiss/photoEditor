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
        {count === 1 ? "Align to canvas" : "Align selection"}{" "}
        <span>{count} selected</span>
      </div>
      <div
        role="group"
        aria-label={count === 1 ? "Align to canvas" : "Align selection"}
      >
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
      {count > 1 && (
        <>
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
        </>
      )}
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
  const min = items.length === 1 ? 0 : Math.min(...boxes.map((b) => b.start));
  const max =
    items.length === 1
      ? limit
      : Math.max(...boxes.map((b) => b.start + b.length));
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

// Measure edge-to-edge gaps within the same row or column.
function neighbors(axis, rect, others) {
  const [pos, size] = axes[axis],
    [cross, depth] = axes[axis === "x" ? "y" : "x"];
  const start = rect[pos],
    end = start + rect[size];
  const before = [],
    after = [];
  for (const o of others) {
    const low = Math.max(rect[cross], o[cross]),
      high = Math.min(rect[cross] + rect[depth], o[cross] + o[depth]);
    if (high <= low) continue;
    const a = o[pos],
      b = a + o[size],
      mid = (low + high) / 2;
    if (b <= start) before.push({ from: b, to: start, mid, outer: a });
    if (a >= end) after.push({ from: end, to: a, mid, outer: b });
  }
  before.sort((a, b) => b.from - a.from);
  after.sort((a, b) => a.to - b.to);
  return { before, after };
}
function distances({ before, after }) {
  const gaps = [];
  if (before[0]) gaps.push(before[0]);
  if (after[0]) gaps.push(after[0]);
  return gaps;
}
const length = (g) => g.to - g.from;
function matchingGap({ before, after }, radius) {
  const candidates = [];
  if (before.length && after.length)
    candidates.push({
      delta: (length(after[0]) - length(before[0])) / 2,
      side: "middle",
    });
  for (const [side, list, sign] of [
    ["before", before, 1],
    ["after", after, -1],
  ]) {
    if (list.length < 2) continue;
    const existing =
      sign === 1 ? list[0].outer - list[1].from : list[1].to - list[0].outer;
    if (existing > 0)
      candidates.push({ delta: sign * (existing - length(list[0])), side });
  }
  return candidates
    .filter((c) => Math.abs(c.delta) <= radius)
    .sort((a, b) => Math.abs(a.delta) - Math.abs(b.delta))[0];
}
function showGaps(overlay, axis, near, match, zoom) {
  const gaps = distances(near);
  if (match?.side === "before" && near.before.length > 1)
    gaps.push({ ...near.before[1], to: near.before[0].outer });
  if (match?.side === "after" && near.after.length > 1)
    gaps.push({ ...near.after[1], from: near.after[0].outer });
  for (const gap of gaps) {
    if (length(gap) < 0.5) continue;
    const line = document.createElement("div");
    line.className = "gapMeasure " + axis;
    if (
      match &&
      (match.side === "middle" ||
        gap !== near[match.side === "before" ? "after" : "before"][0])
    )
      line.classList.add("equal");
    const [pos, size] = axes[axis];
    line.style[pos] = gap.from * zoom + "px";
    line.style[size] = length(gap) * zoom + "px";
    line.style[axis === "x" ? "top" : "left"] = gap.mid * zoom + "px";
    const label = document.createElement("output");
    label.textContent = Math.round(length(gap)) + " px";
    line.append(label);
    overlay.append(line);
  }
}

// DOM guides stay one screen pixel wide and never enter exports or history.
export function installSnapping(canvas, overlay, getZoom, getGuides) {
  const clear = () => {
    overlay.querySelectorAll(".gapMeasure").forEach((line) => line.remove());
    for (const line of overlay.children) line.hidden = true;
  };
  canvas.on("object:moving", ({ target, e }) => {
    clear();
    const zoom = getZoom(),
      radius = 5 / zoom,
      matches = {};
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
      if (e.altKey) break;
      let custom;
      for (const guide of getGuides()) {
        if (guide.hidden || guide.axis !== axis) continue;
        for (const fraction of [0, 0.5, 1]) {
          const delta = guide.at - (rect[pos] + fraction * rect[size]);
          if (
            Math.abs(delta) <= radius &&
            (!custom || Math.abs(delta) < Math.abs(custom.delta))
          )
            custom = { delta, at: guide.at };
        }
      }
      const match = custom || nearest(axis, rect, others, canvas[size], radius);
      const gap = matchingGap(neighbors(axis, rect, others), radius);
      if (
        !custom &&
        gap &&
        (!match || Math.abs(gap.delta) < Math.abs(match.delta))
      ) {
        target.set(pos, target[pos] + gap.delta);
        matches[axis] = gap;
        continue;
      }
      if (gap && match && Math.abs(gap.delta - match.delta) < 0.001)
        matches[axis] = gap;
      if (!match) continue;
      target.set(pos, target[pos] + match.delta);
      const line = overlay.children[index];
      line.style[pos] = (100 * match.at) / canvas[size] + "%";
      line.hidden = false;
    }
    target.setCoords();
    const finalRect = target.getBoundingRect();
    for (const axis of ["x", "y"])
      showGaps(
        overlay,
        axis,
        neighbors(axis, finalRect, others),
        matches[axis],
        zoom,
      );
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
