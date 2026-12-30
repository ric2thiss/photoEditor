import Apps from './Apps.jsx'
import React, { useState, useEffect } from "react";
import {
  Check,
  Palette,
  Settings,
  FolderOpen,
  ImagePlus,
  Presentation,
  Square,
  Smartphone,
  FileText,
  Scaling,
  Keyboard,
  HardDrive,
  Trash2,
} from "lucide-react";

let db;
export async function records(method, value) {
  db ??= new Promise((resolve, reject) => {
    const request = indexedDB.open("ricreates", 1);
    request.onupgradeneeded = () =>
      request.result.createObjectStore("projects", { keyPath: "id" });
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
  const conn = await db;
  return new Promise((resolve, reject) => {
    const tx = conn.transaction(
      "projects",
      method === "getAll" ? "readonly" : "readwrite",
    );
    const req = tx.objectStore("projects")[method](value);
    tx.oncomplete = () => resolve(req.result);
    tx.onabort = () => reject(tx.error);
  });
}
const presets = [
  ["Square post", Square, 1080, 1080, "#dfe6ff", "#374ae4"],
  ["Story", Smartphone, 1080, 1920, "#ffe1ed", "#be3169"],
  ["Presentation", Presentation, 1920, 1080, "#ccf4ec", "#00735a"],
  ["A4 document", FileText, 2480, 3508, "#ffecc5", "#a55308"],
  ["Custom size", Scaling, 0, 0, "#edddff", "#8437c4"],
];
export function Home({
  modal,
  pick,
  start,
  resume,
  notify,
  saving,
  fill,
  setFill,
}) {
  const [list, set] = useState([]);
  useEffect(() => {
    saving
      .then(() => records("getAll"))
      .then((rows) => set(rows.sort((a, b) => b.time - a.time)))
      .catch(() => notify("Local projects unavailable in this browser"));
  }, [saving]);
  return (
    <div className="home">
      <div className="topline">
        <strong>
          <img src="/icon.svg" />
          Ricreates
        </strong>
        <div className="push" />
        <button onClick={() => modal("Shortcuts")}>
          <Keyboard />
          Shortcuts
        </button>
        <Apps />
        <button onClick={() => modal("Settings")}>
          <Settings />
          Settings
        </button>
      </div>
      <div className="wrap">
        <div className="hero">
          <div className="postcard">
            <img src="/Lakeside.jpg" />
            <em>Explore</em>
            <Spark />
          </div>
          <h1>What will you create?</h1>
          <p>Start with a photo, a blank canvas, or a saved project.</p>
          <div className="row">
            <button onClick={() => pick(false, true)}>
              <ImagePlus />
              Edit a photo
            </button>
            <button
              aria-label="Open photo or project"
              title="Import a .ricreates or legacy .mikasa project"
              onClick={() => pick(false)}
            >
              <FolderOpen />
              Open project
            </button>
          </div>
        </div>
        <h2>Create a design</h2>
        <CanvasFill value={fill} onChange={setFill} />
        <div className="presets">
          {presets.map(([name, I, w, h, bg, color]) => (
            <button
              key={name}
              onClick={() => (w ? start(w, h) : modal("New document"))}
            >
              <b style={{ background: bg, color }}>
                <I />
              </b>
              <span>
                {name}
                <small>{w ? w + " × " + h + " px" : "Choose dimensions"}</small>
              </span>
            </button>
          ))}
        </div>
        <h2>
          Recent projects{" "}
          <small>
            <HardDrive />
            Saved in this browser
          </small>
        </h2>
        {list.length ? (
          <div className="recents">
            {list.map(({ id, preview, doc, time }) => (
              <div key={id}>
                <button onClick={() => resume(doc, id)}>
                  <img src={preview} />
                  <span>{doc.title}</span>
                  <small>
                    {doc.pages?.length || 1}{" "}
                    {doc.pages?.length > 1 ? "pages" : "page"} ·{" "}
                    {new Date(time).toLocaleDateString()}
                  </small>
                </button>
                <button
                  aria-label="Delete local project"
                  onClick={async () => {
                    if (
                      confirm("Delete " + doc.title + " from this browser?")
                    ) {
                      try {
                        await records("delete", id);
                        set(list.filter((r) => r.id !== id));
                      } catch {
                        notify("Could not delete project");
                      }
                    }
                  }}
                >
                  <Trash2 />
                </button>
              </div>
            ))}
          </div>
        ) : (
          <div className="empty">
            <FolderOpen />
            Your designs will appear here as you edit.
          </div>
        )}
      </div>
    </div>
  );
}
function Spark() {
  return (
    <svg viewBox="0 0 100 100">
      <path
        fill="#ffdf55"
        d="M50 0Q54 45 100 50Q54 55 50 100Q46 55 0 50Q46 45 50 0"
      />
    </svg>
  );
}
export function CropPhoto({ img, apply }) {
  const w = img.base.width,
    h = img.base.height;
  const [box, set] = useState([
    img.cropX / w,
    img.cropY / h,
    (img.cropX + img.width) / w,
    (img.cropY + img.height) / h,
  ]);
  const [x, y, r, b] = box;
  function drag(e, corner) {
    e.stopPropagation();
    const el = e.currentTarget,
      rect = el.closest(".photoCrop").getBoundingClientRect();
    el.setPointerCapture(e.pointerId);
    const clamp = (v, min, max) => Math.min(max, Math.max(min, v));
    el.onpointermove = (m) => {
      const dx = (m.clientX - e.clientX) / rect.width,
        dy = (m.clientY - e.clientY) / rect.height;
      if (!corner) {
        const a = clamp(dx, -x, 1 - r),
          c = clamp(dy, -y, 1 - b);
        set([x + a, y + c, r + a, b + c]);
        return;
      }
      const next = [...box],
        i = corner.includes("l") ? 0 : 2,
        j = corner.includes("t") ? 1 : 3;
      next[i] = i ? clamp(r + dx, x + 1 / w, 1) : clamp(x + dx, 0, r - 1 / w);
      next[j] =
        j === 3 ? clamp(b + dy, y + 1 / h, 1) : clamp(y + dy, 0, b - 1 / h);
      set(next);
    };
    el.onlostpointercapture = () => (el.onpointermove = null);
  }
  return (
    <>
      <p>Drag corners to crop. Drag inside to reposition.</p>
      <div className="photoCrop">
        <img draggable={false} src={img.srcData} />
        <div
          onPointerDown={(e) => drag(e)}
          style={{
            left: x * 100 + "%",
            top: y * 100 + "%",
            width: (r - x) * 100 + "%",
            height: (b - y) * 100 + "%",
          }}
        >
          {["tl", "tr", "bl", "br"].map((c) => (
            <b
              key={c}
              onPointerDown={(e) => drag(e, c)}
              style={{
                left: c[1] === "l" ? 0 : "100%",
                top: c[0] === "t" ? 0 : "100%",
                cursor:
                  c === "tl" || c === "br" ? "nwse-resize" : "nesw-resize",
              }}
            />
          ))}
        </div>
      </div>
      <button onClick={() => set([0, 0, 1, 1])}>Reset crop</button>
      <button
        className="solid"
        onClick={() =>
          apply({
            cropX: Math.round(x * w),
            cropY: Math.round(y * h),
            width: Math.round(r * w) - Math.round(x * w),
            height: Math.round(b * h) - Math.round(y * h),
          })
        }
      >
        Apply crop
      </button>
    </>
  );
}
import { shortcuts } from "./extras";
const descriptions = {
  Rulers: "Toggle pixel rulers. Drag from a ruler to create a guide.",
  Guides: "Position, lock, hide or remove guides on this page",
  Group: "Move and resize these layers together",
  Ungroup: "Separate the group into editable layers",
  Copy: "Copy the selection across pages",
  Paste: "Insert copied layers on this page",
  Adjust: "Tune light, color and effects on a photo",
  Filters: "Preview and apply color presets",
  Crop: "Crop a photo or change canvas bounds",
  Select: "Trace a region to extract or erase",
  Enhance: "Sharpen, reduce photo noise and upscale the page",
  Attire: "Fit formal clothing to an ID portrait",
  Text: "Add an editable text box",
  Shapes: "Insert a vector shape",
  Draw: "Paint freehand strokes on a new layer",
  Uploads: "Import and reuse photos across pages",
  Layers: "Drag to reorder, blend or hide objects",
  "Move layer": "Drag an object or resize from a corner",
  Pan: "Drag the workspace to look around",
  Resize: "Change page dimensions and placement",
  "Remove BG": "Isolate a subject and refine edges",
  Theme: "Choose workspace colors",
  "Print sheet": "Arrange copies on photo paper",
  Export: "Export selected pages as images or a single PDF",
  Home: "Return to your recent projects",
  "Save project": "Save locally or download an editable copy",
  Undo: "Reverse your last edit",
  Redo: "Restore an undone edit",
  Shortcuts: "View keyboard commands",
  "Delete layer": "Remove the selected object",
  "Add page": "Start a blank page of the same size",
  "Duplicate page": "Copy all layers to a new page",
  "Delete page": "Permanently remove this page",
  "Open photo or project": "Open an image or editable project",
  Settings: "Choose theme and review local storage",
  File: "Create, open, save or print",
  Duplicate: "Copy this layer with a small offset",
  "Crop photo": "Trim the selected photo without losing pixels",
  "Center layer": "Align to the middle of the page",
  "Add image layer": "Choose one or more photos from this device",
  "Fit to screen": "Show the entire page",
  "Zoom in": "Enlarge the canvas view",
  "Zoom out": "Reduce the canvas view",
  Close: "Dismiss this window",
};
const bindings = {
  ...shortcuts,
  "Move layer": "V",
  "Remove BG": "G",
  "Save project": "Ctrl + S",
  Undo: "Ctrl + Z",
  Redo: "Ctrl + Y",
  "Open photo or project": "Ctrl + O",
  "Add page": "Shift + N",
  "Duplicate page": "Shift + D",
  "Zoom in": "+",
  "Zoom out": "−",
  Close: "Esc",
};
export function Hints() {
  useEffect(() => {
    const tip = document.createElement("div");
    tip.className = "hint";
    document.body.append(tip);
    let timeout;
    function hide() {
      clearTimeout(timeout);
      tip.hidden = true;
    }
    function hover(e) {
      const el = e.target.closest("button,input,select,summary,.upper-canvas");
      if (!el || el.contains(e.relatedTarget)) return;
      hide();
      const name =
        el.getAttribute("aria-label") ||
        el.innerText?.trim() ||
        el.title ||
        el.closest("label")?.innerText ||
        el.placeholder;
      const canvas = el.matches(".upper-canvas");
      if (!name && !canvas) return;
      const key =
        (!el.closest(".home,article") || name === "Close") && bindings[name];
      const info = canvas
        ? "Drag corners to resize · Double-click photos to crop · Alt-drag to bypass snapping"
        : el.matches("[type=range]")
          ? name + " · Arrow keys to adjust, double-click to reset"
          : descriptions[name] || el.title || name;
      timeout = setTimeout(() => {
        if (!el.isConnected) return;
        tip.textContent = info + (key ? "  ·  " + key : "");
        tip.hidden = false;
        tip.style.left =
          Math.max(
            6,
            Math.min(innerWidth - tip.offsetWidth - 8, e.clientX + 10),
          ) + "px";
        tip.style.top =
          (e.clientY + tip.offsetHeight + 25 > innerHeight
            ? e.clientY - 12 - tip.offsetHeight
            : e.clientY + 18) + "px";
      }, 450);
    }
    hide();
    document.addEventListener("mouseover", hover);
    const events = ["mouseout", "keydown", "pointerdown", "scroll"];
    events.forEach((k) => document.addEventListener(k, hide, true));
    return () => {
      hide();
      tip.remove();
      document.removeEventListener("mouseover", hover);
      events.forEach((k) => document.removeEventListener(k, hide, true));
    };
  }, []);
  return null;
}
const palette = [
  ["White", "#ffffff"],
  ["Ink", "#16203d"],
  ["Blue", "#3446ed"],
  ["Lilac", "#e4dcff"],
  ["Blush", "#ffdbe7"],
  ["Peach", "#ffdfbe"],
  ["Mint", "#c2f3e0"],
];
export function CanvasFill({ value, onChange }) {
  const [last, setLast] = useState(value || "#ffffff");
  const color = value || last;
  function choose(hex) {
    setLast(hex);
    onChange(hex);
  }
  return (
    <div className="fillChoice" role="group" aria-label="Canvas background">
      <div className="fillHeading">
        <div
          className="fillPreview"
          style={value ? { background: value } : undefined}
        />
        <div>
          <strong>Canvas background</strong>
          <small>
            {value
              ? palette.find(([, hex]) => hex === value)?.[0] || "Custom color"
              : "Transparent"}
          </small>
        </div>
      </div>
      <div className="fillModes">
        <button
          type="button"
          aria-pressed={!!value}
          onClick={() => choose(color)}
        >
          <Palette />
          Color
        </button>
        <button
          type="button"
          aria-pressed={!value}
          onClick={() => onChange("")}
        >
          <span className="canvasChip" />
          Transparent
        </button>
      </div>
      <div className="fillSwatches">
        {palette.map(([name, hex]) => (
          <button
            type="button"
            key={hex}
            aria-label={name}
            title={name + " " + hex}
            aria-pressed={value === hex}
            onClick={() => choose(hex)}
            style={{
              background: hex,
              color: ["Ink", "Blue"].includes(name) ? "white" : "#16203d",
            }}
          >
            {value === hex && <Check />}
          </button>
        ))}
        <label className="customSwatch" title="Choose a custom color">
          <input
            type="color"
            aria-label="Canvas color"
            value={color}
            onChange={(e) => choose(e.target.value)}
          />
        </label>
      </div>
      <input
        className="fillHex"
        type="text"
        aria-label="Background hex color"
        maxLength={7}
        key={color}
        defaultValue={color.toUpperCase()}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            e.target.blur();
          }
        }}
        onBlur={(e) => {
          let hex = e.target.value.trim().replace(/^#/, "");
          if (hex.length === 3) hex = [...hex].map((c) => c + c).join("");
          if (/^[a-f0-9]{6}$/i.test(hex)) {
            choose("#" + hex.toLowerCase());
            e.target.value = "#" + hex.toUpperCase();
          } else e.target.value = color.toUpperCase();
        }}
      />
    </div>
  );
}
