import React, { useMemo, useState, useRef } from "react";
import { ChevronDown } from "lucide-react";
import { curveTable, identity } from "./tones";
function histogram(base, channel) {
  const ctx = document.createElement("canvas").getContext("2d");
  ctx.canvas.width = ctx.canvas.height = 256;
  ctx.drawImage(base, 0, 0, 256, 256);
  const d = ctx.getImageData(0, 0, 256, 256).data;
  const counts = new Uint32Array(256),
    index = ["Red", "Green", "Blue"].indexOf(channel);
  for (let i = 0; i < d.length; i += 4)
    if (d[i + 3])
      counts[
        index < 0
          ? Math.round(0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2])
          : d[i + index]
      ]++;
  const peak = Math.max(1, ...counts);
  return (
    "M0 255 " +
    Array.from(
      counts,
      (n, i) => "L" + i + " " + (255 - 245 * Math.sqrt(n / peak)),
    ).join(" ") +
    " L255 255Z"
  );
}
export function Tones({ img, update, commit }) {
  const [channel, set] = useState("RGB");
  const drag = useRef(null);
  const g = img.grade,
    points =
      Array.isArray(g.curves?.[channel]) &&
      g.curves[channel].length === 5 &&
      g.curves[channel].every(Number.isFinite)
        ? g.curves[channel]
        : identity;
  const hist = useMemo(() => histogram(img.base, channel), [img.base, channel]);
  const colors = {
    RGB: "#fff",
    Red: "#ff7979",
    Green: "#5ee4a3",
    Blue: "#7babff",
  };
  function adjust(i, value) {
    const next = points.slice();
    next[i] = Math.min(255, Math.max(0, Math.round(value)));
    update({ ...g, curves: { ...g.curves, [channel]: next } });
  }
  function position(e) {
    const b = e.currentTarget.getBoundingClientRect();
    return 264 - (273 * (e.clientY - b.top)) / b.height;
  }
  function finish() {
    if (drag.current !== null) {
      drag.current = null;
      commit();
    }
  }
  return (
    <details className="tones">
      <summary>
        Levels &amp; Curves
        <ChevronDown />
      </summary>
      <div className="toneTools">
        {Object.keys(colors).map((c) => (
          <button
            key={c}
            className={c === channel ? "active" : ""}
            onClick={() => set(c)}
          >
            {c}
          </button>
        ))}
      </div>
      <svg
        className="toneGraph"
        aria-label="Tone curve"
        viewBox="-9 -9 273 273"
        onPointerDown={(e) => {
          const b = e.currentTarget.getBoundingClientRect();
          drag.current = Math.min(
            4,
            Math.max(0, Math.round(((e.clientX - b.left) * 4) / b.width)),
          );
          e.currentTarget.setPointerCapture(e.pointerId);
          adjust(drag.current, position(e));
        }}
        onPointerMove={(e) => {
          if (drag.current !== null) adjust(drag.current, position(e));
        }}
        onLostPointerCapture={finish}
      >
        <path d={hist} fill={colors[channel]} opacity=".24" />
        <path
          d="M0 255L255 0M64 0V255M128 0V255M192 0V255M0 64H255M0 128H255M0 192H255"
          stroke="#ffffff44"
          fill="none"
        />
        <polyline
          fill="none"
          stroke={colors[channel]}
          strokeWidth="2"
          points={Array.from(
            curveTable(points),
            (v, i) => i + "," + (255 - v),
          ).join(" ")}
        />
        {identity.map((x, i) => (
          <circle
            key={x}
            cx={x}
            cy={255 - points[i]}
            r="6"
            stroke="#171d33"
            fill={colors[channel]}
            tabIndex={0}
            role="slider"
            aria-label={channel + " curve " + x}
            aria-valuenow={points[i]}
            aria-valuemin={0}
            aria-valuemax={255}
            onKeyDown={(e) => {
              if (["ArrowUp", "ArrowDown"].includes(e.key)) {
                e.preventDefault();
                adjust(i, points[i] + (e.key === "ArrowUp" ? 1 : -1));
                commit();
              }
            }}
          />
        ))}
      </svg>
      <p>Drag points to remap tones. The histogram shows the original photo.</p>
      <div className="toneTools">
        <button
          onClick={() => {
            update({ ...g, curves: { ...g.curves, [channel]: identity } });
            commit();
          }}
        >
          Reset curve
        </button>
        <button
          onClick={() => {
            const { black, white, gamma, curves, ...rest } = g;
            update(rest);
            commit();
          }}
        >
          Reset tones
        </button>
      </div>
      <h3>Input levels · RGB</h3>
      {[
        ["black", "Black point", 0, (g.white ?? 255) - 1, 0],
        ["gamma", "Gamma", 10, 300, 100],
        ["white", "White point", (g.black ?? 0) + 1, 255, 255],
      ].map(([key, label, min, max, def]) => {
        const value = g[key] ?? def;
        return (
          <div className="slider" key={key}>
            <label>
              {label}
              <output>
                {key === "gamma" ? (value / 100).toFixed(2) : value}
              </output>
            </label>
            <input
              type="range"
              aria-label={label}
              min={min}
              max={max}
              value={value}
              onChange={(e) => update({ ...g, [key]: +e.target.value })}
              onPointerUp={commit}
              onKeyUp={commit}
              style={{
                "--pos": (100 * (value - min)) / Math.max(1, max - min) + "%",
                "--zero": "0%",
              }}
            />
          </div>
        );
      })}
    </details>
  );
}
