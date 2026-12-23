import React from "react";
import { surface, cut } from "./image";
export const keys = {
  Adjust: "A",
  Filters: "F",
  Crop: "C",
  Select: "L",
  Text: "T",
  Shapes: "U",
  Draw: "B",
  Uploads: "I",
  Layers: "Y",
  Enhance: "E",
};
export const shortcuts = {
  ...keys,
  Rulers: "Shift + R",
  "Show / hide guides": "Ctrl + ;",
  "Bypass snapping": "Alt + drag",
  "Multiple selection": "Drag / Shift-click",
  "Select all": "Ctrl + A",
  Group: "Ctrl + G",
  Ungroup: "Ctrl + Shift + G",
  Copy: "Ctrl + C",
  Paste: "Ctrl + V",
  "Add page": "Shift + N",
  "Duplicate page": "Shift + D",
  "Select / move": "V",
  Pan: "H",
  Resize: "R",
  "Remove background": "G",
  Theme: "M",
  Export: "X",
  "Print sheet": "P",
  "Fit to screen": "0",
  "Actual pixels": "1",
  Zoom: "Ctrl + wheel or + / −",
  "Open / save": "Ctrl + O / S",
  "Undo / redo": "Ctrl + Z / Y",
  "Delete layer": "Delete / Backspace",
  Bold: "Ctrl + B",
  Italic: "Ctrl + I",
  Underline: "Ctrl + U",
  "Cancel / clear": "Esc",
  Shortcuts: "?",
};
function polygon(n, inner = 1) {
  return (
    Array.from({ length: n }, (_, j) => {
      const a = (j * 2 * Math.PI) / n,
        r = j % 2 ? inner * 49 : 49;
      return (
        (j ? "L" : "M") + (50 + r * Math.sin(a)) + " " + (50 - r * Math.cos(a))
      );
    }).join(" ") + "Z"
  );
}
export const paths = {
  Star: polygon(10, 0.43),
  Heart:
    "M50 96 C40 83 0 57 0 28 C0 -3 36 -8 50 18 C64 -8 100 -3 100 28 C100 57 60 83 50 96Z",
  Diamond: polygon(4),
  Pentagon: polygon(5),
  Hexagon: polygon(6),
  Octagon: polygon(8),
  Burst: polygon(24, 0.72),
  Arrow: "M0 35H55V10L100 50L55 90V65H0Z",
  Cross: "M35 0H65V35H100V65H65V100H35V65H0V35H35Z",
  Bubble:
    "M15 5H85Q100 5 100 20V65Q100 80 85 80H40L15 98L19 80H15Q0 80 0 65V20Q0 5 15 5Z",
  Lightning: "M48 0H92L61 39H90L16 100L39 54H9Z",
  Crescent: "M70 2A50 50 0 1 0 70 98A53 53 0 0 1 70 2Z",
};
export function Outline({ w, h, points, set, mode }) {
  function at(e) {
    let box = e.currentTarget.getBoundingClientRect();
    return [
      Math.min(w, Math.max(0, ((e.clientX - box.left) * w) / box.width)),
      Math.min(h, Math.max(0, ((e.clientY - box.top) * h) / box.height)),
    ];
  }
  return (
    <svg
      className="outlineTool"
      viewBox={"0 0 " + w + " " + h}
      preserveAspectRatio="none"
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        set([at(e)]);
      }}
      onPointerMove={(e) => {
        if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
        let p = at(e);
        set((prev) => {
          if (!prev.length) return [];
          const [a, b] = prev[0];
          return mode === "Lasso"
            ? [...prev, p]
            : [[a, b], [p[0], b], p, [a, p[1]]];
        });
      }}
    >
      <polygon
        points={points.join(" ")}
        fill="#ffffff22"
        stroke="black"
        strokeWidth="2"
        vectorEffect="non-scaling-stroke"
      />
      <polygon
        points={points.join(" ")}
        fill="none"
        stroke="white"
        strokeWidth="2"
        strokeDasharray="5 5"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}
export async function extract(img, points, auto) {
  let x = Infinity,
    y = Infinity,
    r = 0,
    b = 0;
  for (const [i, j] of points) {
    x = Math.min(x, Math.floor(i));
    y = Math.min(y, Math.floor(j));
    r = Math.max(r, Math.ceil(i));
    b = Math.max(b, Math.ceil(j));
  }
  if (r - x < 3 || b - y < 3) throw Error("Draw a larger selection.");
  const ctx = surface(r - x, b - y);
  ctx.translate(-x, -y);
  ctx.beginPath();
  for (const p of points) ctx.lineTo(...p);
  ctx.closePath();
  ctx.clip();
  img.render(ctx);
  return {
    x,
    y,
    url: auto ? await cut(ctx.canvas, -1) : ctx.canvas.toDataURL(),
  };
}
export function enhance(source, w, h, strength) {
  const ctx = surface(w, h);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(source, 0, 0, w, h);
  if (strength) {
    const f = ctx.getImageData(0, 0, w, h),
      d = f.data;
    ctx.filter = "blur(1.4px)";
    ctx.globalCompositeOperation = "copy";
    ctx.drawImage(ctx.canvas, 0, 0);
    const low = ctx.getImageData(0, 0, w, h).data;
    for (let i = 0; i < d.length; i += 4)
      for (let j = i; j < i + 3; j++) d[j] += ((d[j] - low[j]) * strength) / 50;
    ctx.putImageData(f, 0, 0);
  }
  return ctx.canvas.toDataURL();
}
