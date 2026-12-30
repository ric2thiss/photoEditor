import Apps from './Apps.jsx'
import { autoFit, faceFrame } from "./pose";
import { Attire, fitAttire, collar } from "./Attire";
import { Shirt } from "lucide-react";
import { StudioText, registerFont, uploadFont } from "./lettering";
import { TextTools, loadFont, textToggle } from "./TextTools";
import { GuideOverlay, GuidePanel, readGuides } from "./Guides";
import { House, HardDrive, Ruler, Grid2X2 } from "lucide-react";
import { Tones } from "./Tones.jsx";
import { Arrange, arrange, installSnapping } from "./Arrange";
import { packHistory, unpackHistory } from "./history";
import { CanvasFill } from "./Studio";
import { PagePicker, exportPages } from "./PageExport";
import { Home, Hints, CropPhoto, records } from "./Studio";
import { keys, shortcuts, paths, Outline, extract } from "./extras";
import Refine from "./Refine";
import PrintSheet from "./PrintSheet";
import Background from "./Background";
import { Lasso, ScanSearch, Keyboard } from "lucide-react";
import React, { useState, useEffect } from "react";
import { createRoot } from "react-dom/client";
import {
  Canvas,
  StaticCanvas,
  ActiveSelection,
  Group,
  util,
  FabricImage,
  Rect,
  Ellipse,
  Triangle,
  Path,
  PencilBrush,
  FabricObject,
} from "fabric";
import {
  ChevronDown,
  Undo2,
  Redo2,
  Pencil,
  Palette,
  Printer,
  Download,
  Save,
  SlidersHorizontal,
  Blend,
  Crop,
  Type,
  Shapes,
  Brush,
  Layers,
  ImagePlus,
  MousePointer2,
  Hand,
  Scan,
  Minus,
  Plus,
  RotateCcw,
  Sun,
  Contrast,
  SunMedium,
  Moon,
  Thermometer,
  Droplet,
  Aperture,
  Focus,
  SunDim,
  Sparkles,
  ScanLine,
  Scaling,
  FlipHorizontal,
  RotateCw,
  Eye,
  EyeOff,
  Trash2,
  Copy,
  ArrowUp,
  ArrowDown,
  X,
  Check,
  FolderOpen,
  FilePlus,
  FileImage,
  LockKeyhole,
  PanelRight,
  SquareSplitHorizontal,
} from "lucide-react";
import { paint, cut, surface } from "./image";
import "./style.css";
const tools = {
  Adjust: SlidersHorizontal,
  Filters: Blend,
  Crop,
  Select: Lasso,
  Enhance: ScanSearch,
  Attire: Shirt,
  Text: Type,
  Shapes,
  Draw: Brush,
  Uploads: ImagePlus,
  Layers,
};
const groups = {
  Light: {
    Exposure: SunDim,
    Brightness: Sun,
    Contrast,
    Highlights: SunMedium,
    Shadows: Moon,
  },
  Color: {
    Temperature: Thermometer,
    Tint: Droplet,
    Saturation: Blend,
    Vibrance: Aperture,
  },
  Effects: { Vignette: Focus, Blur: Droplet },
};
const looks = {
  Original: {},
  Alpine: { Contrast: 22, Temperature: -20, Saturation: 16 },
  Golden: { Highlights: 14, Temperature: 42, Vibrance: 25 },
  Mono: { Saturation: -100, Contrast: 25 },
  Film: { Shadows: 32, Contrast: -14, Temperature: 12, Saturation: -22 },
  Dusk: { Tint: 30, Temperature: -25, Vignette: 50 },
  Noir: { Saturation: -100, Contrast: 55, Vignette: 70 },
  Vivid: { Vibrance: 65, Contrast: 15 },
};
const sizes = {
  "1 × 1 in": [300, 300],
  "2 × 2 in": [600, 600],
  "Passport · 35 × 45 mm": [413, 531],
  "US visa · 2 × 2 in": [600, 600],
  "Visa · 33 × 48 mm": [390, 567],
  "Square post": [1080, 1080],
  Story: [1080, 1920],
  Landscape: [1920, 1080],
};
const themes = ["Luminous Blue", "Dark", "Light", "Midnight", "Forest", "Plum"];
let canvas,
  W = 1800,
  H = 1200,
  title = "Untitled",
  past = [],
  future = [],
  refresh = () => {},
  notify,
  fit,
  loading = false;
Object.assign(FabricObject.ownDefaults, {
  borderColor: "#fff",
  cornerColor: "#fff",
  cornerStrokeColor: "#222",
  transparentCorners: false,
  cornerSize: 10,
  cornerStyle: "circle",
});
const objects = () => canvas?.getObjects() || [],
  selected = () => canvas?.getActiveObject();
function backgroundValue() {
  return (
    objects().find((o) => o.backdrop && o.visible) ||
    canvas?.backgroundColor ||
    ""
  );
}
async function loadBackdrop(file) {
  const layer = await picture(await read(file));
  layer.label = "Photo background";
  layer.backdrop = true;
  return layer;
}
function setBackdrop(choice) {
  const old = objects().find((o) => o.backdrop);
  if (old) canvas.remove(old);
  canvas.backgroundColor = typeof choice === "string" ? choice : "";
  if (choice?.srcData) {
    if (!uploads.some((a) => a.src === choice.srcData))
      uploads.push({ name: choice.label, src: choice.srcData });
    choice.scale(Math.max(W / choice.width, H / choice.height));
    canvas.insertAt(0, choice);
    canvas.centerObject(choice);
  }
}
function read(file) {
  return new Promise((res, rej) => {
    let r = new FileReader();
    r.onload = () => res(r.result);
    r.onerror = rej;
    r.readAsDataURL(file);
  });
}
function save(url, name) {
  let a = document.createElement("a");
  a.download = name;
  a.href = url;
  a.click();
}
const layerProps =
  "left top width height scaleX scaleY angle flipX flipY opacity visible fill stroke strokeWidth fontFamily fontSize fontWeight fontStyle underline linethrough charSpacing lineHeight textBackgroundColor paintFirst bend effect effectColor effectSize effectX effectY attire textAlign text rx ry label cropX cropY globalCompositeOperation skewX skewY";
let guides = [],
  projectFonts = [];
function changeGuides(next) {
  guides = next;
  commit();
}
function snapshot() {
  return {
    ricreates: 1,
    title,
    W,
    H,
    background: canvas.backgroundColor,
    guides,

    selection:
      selected() instanceof ActiveSelection
        ? selectionItems().map((o) => objects().indexOf(o))
        : objects().indexOf(selected()),
    layers: objects().map(layerData),
  };
}
function layerData(o) {
  const props = {};
  for (const key of layerProps.split(" "))
    if (o[key] != null) props[key] = o[key];
  // ActiveSelection uses local coordinates. Store each member in page space.
  if (o.group instanceof ActiveSelection) {
    const { translateX, translateY, scaleX, scaleY, angle, skewX, skewY } =
      util.qrDecompose(o.calcTransformMatrix());
    Object.assign(props, {
      left: translateX,
      top: translateY,
      scaleX,
      scaleY: Math.abs(scaleY),
      flipX: false,
      flipY: scaleY < 0,
      angle,
      skewX,
      skewY,
    });
  }
  return {
    type: o.type,
    props,
    children: o instanceof Group ? o.getObjects().map(layerData) : undefined,
    path: o.path,
    src: o.srcData,
    backdrop: o.backdrop,
    original: o.original?.srcData,
    grade: o.grade,
  };
}
function selectionItems() {
  const items = new Set(canvas.getActiveObjects());
  return objects().filter((o) => items.has(o));
}
function selectItems(items) {
  canvas.discardActiveObject();
  if (items.length)
    canvas.setActiveObject(
      items.length === 1 ? items[0] : new ActiveSelection(items, { canvas }),
    );
  canvas.requestRenderAll();
  refresh();
}
function arrangeSelection(axis, fraction) {
  const items = selectionItems();
  if (items.length < (fraction === undefined ? 3 : 1)) return;
  canvas.discardActiveObject();
  const changed = arrange(items, axis, fraction, axis === "x" ? W : H);
  selectItems(items);
  if (changed) commit();
}
function groupItems() {
  const items = selectionItems();
  if (items.length < 2) return;
  const index = objects().indexOf(items.at(-1)) - items.length + 1;
  canvas.discardActiveObject();
  canvas.remove(...items);
  const group = new Group(items);
  group.label = "Group";
  canvas.insertAt(index, group);
  selectItems([group]);
  commit();
}
function ungroupItems() {
  const group = selected();
  if (!(group instanceof Group) || group instanceof ActiveSelection) return;
  const index = objects().indexOf(group);
  canvas.discardActiveObject();
  canvas.remove(group);
  const children = group.removeAll();
  for (const child of children)
    child.set("opacity", child.opacity * group.opacity);
  canvas.insertAt(index, ...children);
  selectItems(children);
  commit();
}
let clipboard;
function copyItems() {
  const items = selectionItems();
  if (!items.length) return;
  clipboard = { layers: items.map(layerData), source: active };
  notify(
    "Copied " + items.length + " " + (items.length === 1 ? "layer" : "layers"),
  );
}
function pasteItems(data = clipboard, offset = false) {
  if (!data) return;
  run(async () => {
    const items = await loadLayers({
      ricreates: 1,
      W,
      H,
      title,
      layers: data.layers,
    });
    let dx = offset || data.source === active ? 15 : 0,
      dy = dx;
    const bounds = items.map((o) => o.getBoundingRect());
    const left = Math.min(...bounds.map((b) => b.left)),
      top = Math.min(...bounds.map((b) => b.top));
    const right = Math.max(...bounds.map((b) => b.left + b.width)),
      bottom = Math.max(...bounds.map((b) => b.top + b.height));
    if (right + dx <= 0 || left + dx >= W) dx = (W - left - right) / 2;
    if (bottom + dy <= 0 || top + dy >= H) dy = (H - top - bottom) / 2;
    canvas.discardActiveObject();
    for (const item of items) {
      delete item.backdrop;
      item.set({ left: item.left + dx, top: item.top + dy });
    }
    canvas.add(...items);
    selectItems(items);
    loading = false;
    commit();
  });
}
let pages = [],
  histories = [],
  active = 0,
  uploads = [],
  id,
  saving = Promise.resolve(),
  timer,
  showEditor,
  zoomLevel = 1;
function controls(o) {
  if (o.attire) o.perPixelTargetFind = true;
  o.set({
    cornerSize: 13 / zoomLevel,
    touchCornerSize: 22 / zoomLevel,
    borderScaleFactor: 1.5 / zoomLevel,
    cornerStrokeColor: "#394cff",
    borderColor: "#394cff",
  });
  o.setCoords();
}
function documentData() {
  pages[active] = snapshot();
  return {
    ...(pages.length === 1
      ? pages[0]
      : { ricreates: 1, title, pages: [...pages], active }),
    uploads: [...uploads],
    fonts: projectFonts,
    history: packHistory(
      pages.map((_, i) => (i === active ? { past, future } : histories[i])),
      uploads,
    ),
  };
}
function persist(snapshotDoc) {
  clearTimeout(timer);
  if (!id) return;
  const row = {
    id,
    time: Date.now(),
    doc: snapshotDoc ?? documentData(),
    preview: canvas.toDataURL({
      format: "png",
      multiplier: Math.min(1, 320 / Math.max(W, H)),
    }),
  };
  saving = saving
    .then(() => records("put", row))
    .then(() => true)
    .catch(() => {
      notify(
        "Couldn’t save in this browser. Download a .ricreates copy to keep your edits.",
      );
      return false;
    });
  return saving;
}
function schedule() {
  clearTimeout(timer);
  timer = setTimeout(persist, 400);
}
function init(doc, key) {
  clipboard = null;
  id = key || crypto.randomUUID();
  const { history, fonts, uploads: storedUploads, ...single } = doc;
  projectFonts = fonts || [];
  pages = doc.pages || [single];
  active = doc.active ?? 0;
  uploads = Array.isArray(storedUploads)
    ? storedUploads.filter(
        (a) =>
          typeof a?.src === "string" &&
          a.src.startsWith("data:image/") &&
          typeof a.name === "string",
      )
    : [];
  histories = unpackHistory(history, pages, uploads, valid);
  for (const page of pages)
    for (const l of page.layers)
      if (l.src && !l.props.attire && !uploads.some((a) => a.src === l.src))
        uploads.push({ src: l.src, name: l.props.label || "Photo" });
  ({ past, future } = histories[active] ?? { past: [snapshot()], future: [] });
  showEditor();
}
async function resume(doc, key) {
  if (id) persist();
  if (!doc.pages) doc = { ...doc, active: 0 };
  if (
    doc.pages &&
    (!Array.isArray(doc.pages) ||
      doc.ricreates !== 1 ||
      !Number.isInteger(doc.active) ||
      !doc.pages[doc.active] ||
      doc.pages.some(
        (p) =>
          !Array.isArray(p?.layers) ||
          p.layers.some((l) => !l?.props) ||
          !valid(p.W, p.H),
      ))
  )
    throw Error("Invalid pages");
  if (doc.fonts !== undefined) {
    if (!Array.isArray(doc.fonts)) throw Error("Invalid project fonts");
    for (const font of doc.fonts) await registerFont(font);
  }
  await restore(
    doc.pages ? { ...doc.pages[doc.active], title: doc.title } : doc,
  );
  init(doc, key);
  fit();
}
function switchPage(index, action) {
  run(async () => {
    pages[active] = snapshot();
    const next = [...pages];
    if (action === "delete") next.splice(active, 1);
    if (action === "copy") next.splice(index, 0, pages[active]);
    if (action === "add")
      next.push({
        ricreates: 1,
        W,
        H,
        background: canvas.backgroundColor || "",
        layers: [],
      });
    await restore({ ...next[index], title });
    if (clipboard && action === "delete") {
      if (clipboard.source === active) clipboard.source = null;
      else if (clipboard.source > active) clipboard.source--;
    }
    if (clipboard && action === "copy" && clipboard.source >= index)
      clipboard.source++;
    histories[active] = { past, future };
    if (action === "delete") histories.splice(active, 1);
    if (action === "copy" || action === "add") histories.splice(index, 0, null);
    pages = next;
    active = index;
    ({ past, future } = histories[index] ?? { past: [snapshot()], future: [] });
    showEditor();
    fit();
    schedule();
  });
}
function commit() {
  if (loading) return;
  past.push(snapshot());
  schedule();
  if (past.length > 40) past.shift();
  future = [];
  canvas.requestRenderAll();
  refresh();
}
function dimensions(w, h) {
  W = w;
  H = h;
  canvas.setDimensions({ width: w, height: h });
  fit();
}
function grade(o, g) {
  if (!o?.base) return;
  o.grade = g;
  const { width, height } = o;
  let element = o.base;
  if (Object.keys(g).length) element = paint(o.base, g);
  else if (o.original) {
    // Render transparent cutouts from the same full-resolution surface on restore.
    const ctx = surface(o.base.width, o.base.height);
    ctx.drawImage(o.base, 0, 0);
    element = ctx.canvas;
  }
  o.setElement(element);
  o.set({ width, height });
  o.setCoords();
  canvas.requestRenderAll();
  refresh();
}
async function picture(src) {
  if (!/^data:image\/(png|jpeg|jpg|webp|avif|gif|bmp);base64,/i.test(src))
    throw Error("Choose a raster image such as JPG, PNG or WebP.");
  const o = await FabricImage.fromURL(src);
  o.srcData = src;
  o.base = o.getElement();
  o.grade = {};
  return o;
}
function valid(w, h) {
  return (
    Number.isInteger(w) &&
    Number.isInteger(h) &&
    w > 0 &&
    h > 0 &&
    w <= 10000 &&
    h <= 10000 &&
    w * h <= 32000000
  );
}
async function loadLayers(doc) {
  if (
    (doc.ricreates ?? doc.mikasa ?? doc.forma) !== 1 ||
    !valid(doc.W, doc.H) ||
    typeof doc.title !== "string"
  )
    throw Error("Invalid Ricreates project");
  const layers = await Promise.all(
    doc.layers.map(async function hydrate(l) {
      const p = l.props;
      if (
        Object.entries(p).some(
          ([k, v]) =>
            !layerProps.split(" ").includes(k) ||
            !["number", "boolean", "string"].includes(typeof v),
        )
      )
        throw Error("Invalid layer");
      if (l.type === "group") {
        if (!Array.isArray(l.children) || !l.children.length)
          throw Error("Invalid group");
        const children = await Promise.all(l.children.map(hydrate));
        return new Group(children).set(p);
      }
      if (l.type === "image") {
        let o = await picture(l.src);
        if (l.backdrop === true) o.backdrop = true;
        if (l.original) {
          const source = await picture(l.original);
          if (source.width !== o.width || source.height !== o.height)
            throw Error("Original image size mismatch");
          o.original = { srcData: l.original, base: source.base };
        }
        grade(o, l.grade || {});
        return o.set(p);
      }
      if (l.type === "textbox") {
        await loadFont(p.fontFamily);
        return new StudioText(p.text, p);
      }
      if (l.type === "path") return new Path(l.path, p);
      const Shape = { rect: Rect, triangle: Triangle, ellipse: Ellipse }[
        l.type
      ];
      return new Shape(p);
    }),
  );
  return layers;
}
async function restore(doc) {
  const layers = await loadLayers(doc);
  canvas.clear();
  guides = readGuides(doc);
  title = doc.title;
  canvas.backgroundColor =
    typeof doc.background === "string" ? doc.background : "";
  canvas.add(...layers);
  if (Array.isArray(doc.selection))
    selectItems(
      layers.filter((l, i) => l.visible && doc.selection.includes(i)),
    );
  else if (Number.isInteger(doc.selection) && layers[doc.selection]?.visible)
    canvas.setActiveObject(layers[doc.selection]);
  dimensions(doc.W, doc.H);
  canvas.requestRenderAll();
}
async function run(fn) {
  if (loading) return;
  loading = true;
  refresh();
  try {
    await fn();
  } catch (e) {
    console.error(e);
    notify(e.message || "Could not open file");
  } finally {
    loading = false;
    refresh();
  }
}
function historyMove(back) {
  const from = back ? past : future,
    to = back ? future : past;
  if (from.length <= Number(back)) return;
  run(async () => {
    await restore({ ...from.at(back ? -2 : -1), title });
    to.push(from.pop());
    schedule();
  });
}
function add(o, label) {
  o.label = label;
  canvas.add(o);
  canvas.centerObject(o);
  canvas.setActiveObject(o);
  commit();
}
async function openFile(file, layer = false) {
  if (!file) return;
  await run(async () => {
    if (/\.(ricreates|mikasa|forma|json)$/i.test(file.name)) {
      await resume(JSON.parse(await file.text()));
      schedule();
      return;
    } else {
      let o = await picture(await read(file)),
        name = file.name.replace(/\.[^.]+$/, "");
      if (layer) {
        if (!uploads.some((a) => a.src === o.srcData))
          uploads.push({ src: o.srcData, name });
        o.scale(Math.min((W * 0.75) / o.width, (H * 0.75) / o.height, 1));
        o.label = name;
        canvas.add(o);
        canvas.centerObject(o);
        canvas.setActiveObject(o);
      } else {
        if (!valid(o.width, o.height))
          throw Error("Maximum 32 megapixels and 10,000 px per side");
        if (id) persist();
        canvas.clear();
        guides = [];
        title = name;
        dimensions(o.width, o.height);
        o.label = "Background";
        canvas.add(o);
        canvas.centerObject(o);
        canvas.setActiveObject(o);
        init(snapshot());
        schedule();
        return;
      }
    }
    loading = false;
    commit();
  });
}
function resize(w, h, mode, x, y) {
  if (!valid(w, h))
    return notify(
      "Enter whole pixels up to 10,000 per side and 32 megapixels.",
    );
  canvas.discardActiveObject();
  const scale =
    mode === "Crop"
      ? 1
      : mode === "Fit"
        ? Math.min(w / W, h / H)
        : Math.max(w / W, h / H);
  transformPage(
    w,
    h,
    scale,
    ((w - W * scale) * x) / 100,
    ((h - H * scale) * y) / 100,
  );
}
function transformPage(w, h, scale, dx, dy) {
  for (const o of objects()) {
    o.set({
      left: o.left * scale + dx,
      top: o.top * scale + dy,
      scaleX: o.scaleX * scale,
      scaleY: o.scaleY * scale,
    });
    o.setCoords();
  }
  guides = guides
    .map((g) => ({
      ...g,
      at: Math.round(g.at * scale + (g.axis === "x" ? dx : dy)),
    }))
    .filter((g) => g.at >= 0 && g.at <= (g.axis === "x" ? w : h));
  dimensions(w, h);
  commit();
}
function Icon({ icon: I, label, ...props }) {
  return (
    <button title={label} aria-label={label} {...props}>
      <I />
    </button>
  );
}
function Slider({
  name,
  icon: I,
  value,
  onChange,
  onEnd,
  min = -100,
  max = 100,
}) {
  return (
    <div
      className="slider"
      onDoubleClick={() => {
        onChange(Math.max(min, 0));
        onEnd?.();
      }}
    >
      <label>
        {I && <I />}
        {name}
        <output>{value}</output>
      </label>
      <input
        aria-label={name}
        type="range"
        min={min}
        max={max}
        value={value}
        onChange={(e) => onChange(+e.target.value)}
        onPointerUp={onEnd}
        onKeyUp={onEnd}
        style={{
          "--pos": (100 * (value - min)) / (max - min) + "%",
          "--zero": min === 0 ? "0%" : "50%",
        }}
      />
    </div>
  );
}
function App() {
  const [rulers, setRulers] = useState(() => localStorage.rulers === "true");
  function toggleRulers() {
    localStorage.rulers = String(!rulers);
    setRulers(!rulers);
  }
  const [, draw] = useState(0),
    [tool, T] = useState("Adjust"),
    [dialog, D] = useState(""),
    [theme, setTheme] = useState(
      { Graphite: "Dark", Paper: "Light" }[localStorage.theme] ||
        localStorage.theme ||
        themes[0],
    ),
    [message, M] = useState(""),
    [hand, P] = useState(false),
    [zoom, Z] = useState(1),
    [color, C] = useState("#ffffff"),
    [brush, B] = useState(12),
    [size, S] = useState([W, H]),
    [mode, F] = useState("Fill"),
    [pos, A] = useState([50, 50]),
    [format, E] = useState("PNG"),
    [quality, Q] = useState(95),
    [tol, L] = useState(60),
    [points, setPoints] = useState([]),
    [selection, setSelection] = useState("Lasso"),
    [factor, setFactor] = useState(2),
    [amount, setAmount] = useState(40),
    [noise, setNoise] = useState(20),
    [collapsed, K] = useState(false);
  refresh = () => draw((n) => n + 1);
  notify = (m) => {
    M(m);
    clearTimeout(window.toast);
    window.toast = setTimeout(() => M(""), 4000);
  };
  const o = selected(),
    img = o?.base ? o : null,
    view = () => document.querySelector(".view");
  fit = () =>
    Z(
      Math.max(
        0.01,
        Math.min(
          (view().clientWidth - 72) / W,
          (view().clientHeight - 44) / H,
          1,
        ),
      ),
    );
  function magnify(mult, x, y) {
    const v = view(),
      b = v.querySelector(".board"),
      rect = b.getBoundingClientRect(),
      box = v.getBoundingClientRect();
    x ??= box.left + box.width / 2;
    y ??= box.top + box.height / 2;
    const fx = (x - rect.left) / rect.width,
      fy = (y - rect.top) / rect.height;
    Z((n) => Math.min(16, Math.max(0.01, n * mult)));
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        const r = b.getBoundingClientRect();
        v.scrollBy(r.left + r.width * fx - x, r.top + r.height * fy - y);
      }),
    );
  }
  const photoTarget =
    img && !img.attire && !img.backdrop
      ? img
      : objects().findLast(
          (l) => l.base && l.visible && !l.attire && !l.backdrop,
        );
  function enhancePhoto(scale) {
    if (!photoTarget) return;
    run(async () => {
      await new Promise((resolve) => setTimeout(resolve, 25));
      grade(photoTarget, { ...photoTarget.grade, sharpness: amount, noise });
      if (scale !== 1)
        resize(Math.round(W * scale), Math.round(H * scale), "Fill", 50, 50);
      canvas.setActiveObject(photoTarget);
      loading = false;
      commit();
      notify("Photo enhanced · " + W + " × " + H + " px");
    });
  }

  async function fitPortrait(item) {
    if (photoTarget) {
      try {
        if (await autoFit(photoTarget, item, collar(item))) {
          notify("Fitted to face and shoulders");
          return;
        }
      } catch (error) {
        console.warn(error);
      }
      notify(
        "Could not locate face and shoulders. Adjust the outfit manually.",
      );
    }
    fitAttire(item, W, H);
  }

  const [idColor, setIdColor] = useState("#ffffff");
  function cropID(w, h) {
    if (!photoTarget) return resize(w, h, "Fill", 50, 50);
    run(async () => {
      canvas.discardActiveObject();
      let frame;
      try {
        frame = await faceFrame(photoTarget, w, h);
      } catch (error) {
        console.warn(error);
      }
      loading = false;
      if (!frame) {
        if (w !== W || h !== H) resize(w, h, "Fill", 50, 50);
        notify("No clear face found. Center the photo manually.");
        return;
      }
      transformPage(w, h, frame.scale, frame.x, frame.y);
      notify("Face centered · " + w + " × " + h + " px");
    });
  }
  function removeIDBackground() {
    run(async () => {
      const target = photoTarget;
      if (!target.original) {
        const pic = await picture(await cut(target.base, 0));
        target.original ??= { srcData: target.srcData, base: target.base };
        target.base = pic.base;
        target.srcData = pic.srcData;
        grade(target, target.grade);
      }
      setBackdrop(idColor);
      loading = false;
      commit();
      notify(
        "ID background changed to " +
          (idColor === "#ffffff" ? "white" : idColor),
      );
    });
  }
  function applyAttire({ label, url }) {
    run(async () => {
      const response = await fetch(url);
      if (!response.ok) throw Error("Unable to load outfit");
      const item = await picture(await read(await response.blob()));
      item.attire = label;
      item.label = label;
      if (!o?.attire) await fitPortrait(item);
      if (o?.attire) {
        const index = objects().indexOf(o);
        const scaleX = (o.scaleX * o.width) / item.width,
          scaleY = (o.scaleY * o.width) / item.width;
        const shift =
          (0.5 - collar(item)) * item.height * scaleY -
          (0.5 - collar(o)) * o.height * o.scaleY;
        const radians = (o.angle * Math.PI) / 180;
        item.set({
          left: o.left - Math.sin(radians) * shift,
          top: o.top + Math.cos(radians) * shift,
          scaleX,
          scaleY,
          angle: o.angle,
        });
        canvas.remove(o);
        canvas.insertAt(index, item);
      } else canvas.add(item);
      canvas.setActiveObject(item);
      loading = false;
      commit();
    });
  }
  function panel(t) {
    setPoints([]);
    T(t);
    P(false);
    K(false);
    if (t === "Crop") {
      S([W, H]);
      A([50, 50]);
      F("Crop");
    }
  }
  function replaceCutout(makeImage, refine = false, choice) {
    D("");
    run(async () => {
      if (makeImage) {
        const pic = await picture(await makeImage());
        img.original ??= { srcData: img.srcData, base: img.base };
        img.base = pic.base;
        img.srcData = pic.srcData;
        grade(img, img.grade);
      }
      if (choice !== undefined) setBackdrop(choice);
      loading = false;
      commit();
      panel("Layers");
      if (refine) D("Refine edges");
    });
  }
  function modal(t) {
    D(t);
    S([W, H]);
    A([50, 50]);
    F("Fill");
  }
  function change(p) {
    o.set(p);
    o.setCoords();
    commit();
  }
  function remove() {
    if (selected() && !selected().isEditing) {
      const items = selectionItems();
      canvas.discardActiveObject();
      canvas.remove(...items);
      commit();
    }
  }

  const [home, setHome] = useState(true),
    [fill, setFill] = useState("#ffffff");
  showEditor = () => {
    setHome(false);
    panel(objects().length ? "Adjust" : "Uploads");
    C("#202020");
    D("");
  };
  function start(w, h) {
    if (id) persist();
    canvas.clear();
    guides = [];
    title = "Untitled";
    canvas.backgroundColor = fill;
    dimensions(w, h);
    init(snapshot());
    schedule();
    canvas.requestRenderAll();
    refresh();
  }
  function pick(layer, photo = false) {
    let el = document.createElement("input");
    el.type = "file";
    el.accept =
      "image/*" + (layer || photo ? "" : ",.ricreates,.mikasa,.forma,.json");
    el.multiple = !!layer;
    el.onchange = async () => {
      if (layer) panel("Uploads");
      for (const file of el.files) await openFile(file, layer);
    };
    el.click();
    D("");
  }
  useEffect(() => {
    canvas = new Canvas("art", {
      enableRetinaScaling: false,
      preserveObjectStacking: true,
      selection: true,
      selectionKey: "shiftKey",
      selectionColor: "rgba(57,76,255,.13)",
      selectionBorderColor: "#394cff",
    });
    canvas.freeDrawingBrush = new PencilBrush(canvas);
    installSnapping(
      canvas,
      document.querySelector(".snapGuides"),
      () => zoomLevel,
      () => guides,
    );
    canvas.on("object:modified", commit);
    canvas.on("path:created", (e) => {
      e.path.label = "Brush stroke";
      commit();
    });
    for (let e of [
      "selection:created",
      "selection:updated",
      "selection:cleared",
    ])
      canvas.on(e, () => {
        if (selected() instanceof ActiveSelection) controls(selected());
        refresh();
      });
    let lastWidth = 0,
      lastHeight = 0;
    new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      if (
        Math.abs(lastWidth - width) > 25 ||
        Math.abs(lastHeight - height) > 25
      ) {
        lastWidth = width;
        lastHeight = height;
        fit();
      }
    }).observe(view());
    window.addEventListener(
      "wheel",
      (e) => {
        if ((!e.ctrlKey && !e.metaKey) || !e.target.closest("section")) return;
        e.preventDefault();
        magnify(Math.exp(-Math.sign(e.deltaY) * 0.17), e.clientX, e.clientY);
      },
      { passive: false },
    );
    canvas.on("text:changed", schedule);
    canvas.on("object:added", ({ target }) => controls(target));
    canvas.on("mouse:dblclick", ({ target }) => {
      if (target?.base) {
        canvas.setActiveObject(target);
        D("Crop photo");
      }
    });
    document.addEventListener("visibilitychange", () => {
      if (document.hidden && id) persist();
    });
    window.addEventListener("pagehide", () => {
      if (id) persist();
    });
    window.addEventListener("copy", (e) => {
      if (
        !id ||
        loading ||
        !selected() ||
        selected().isEditing ||
        document.querySelector(".shade") ||
        e.target.matches?.("input,textarea,select") ||
        window.getSelection()?.toString()
      )
        return;
      e.preventDefault();
      copyItems();
      e.clipboardData.setData("text/plain", "Ricreates layers");
    });
    window.addEventListener("paste", (e) => {
      if (!id || loading) return;
      if (document.querySelector(".shade")) return;
      if (
        selected()?.isEditing ||
        e.target.matches?.("input:not([type=range]),textarea")
      )
        return;
      if (
        clipboard &&
        e.clipboardData.getData("text/plain") === "Ricreates layers"
      ) {
        e.preventDefault();
        pasteItems();
        return;
      }
      let f = e.clipboardData.files[0];
      if (f) {
        e.preventDefault();
        panel("Layers");
        openFile(f, true);
      }
    });
    window.ondragover = (e) => e.preventDefault();
    window.ondrop = (e) => {
      e.preventDefault();
      if (document.querySelector(".shade")) return;
      const f = e.dataTransfer.files[0];
      if (f) {
        panel("Adjust");
        openFile(f, !!id && f.type.startsWith("image/"));
      }
    };
  }, []);
  useEffect(() => {
    canvas.isDrawingMode = tool === "Draw" && !hand;
    Object.assign(canvas.freeDrawingBrush, { width: brush, color });

    window.onkeydown = (e) => {
      if (home && !dialog) return;
      if (!home && (e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        if (!loading && !dialog) {
          selected()?.exitEditing?.();
          D("Save project");
        }
        return;
      }
      if (e.key === "Escape") {
        setPoints([]);
        D("");
        P(false);
        return;
      }
      if (
        dialog ||
        loading ||
        selected()?.isEditing ||
        e.target.matches("input:not([type=range]),select,textarea")
      )
        return;
      if (e.isComposing || e.target.isContentEditable) return;
      if (["Delete", "Backspace"].includes(e.key)) {
        if (
          !e.ctrlKey &&
          !e.metaKey &&
          !e.altKey &&
          !e.shiftKey &&
          selected() &&
          !e.target.matches("input,select,textarea")
        ) {
          e.preventDefault();
          if (!e.repeat) remove();
        }
        return;
      }
      const key = e.key.toUpperCase();
      if (e.shiftKey && !e.ctrlKey && !e.metaKey && !e.altKey) {
        if (key === "R") return toggleRulers();
        if (key === "N") return switchPage(pages.length, "add");
        if (key === "D") return switchPage(active + 1, "copy");
      }
      if (["+", "=", "-"].includes(key)) {
        e.preventDefault();
        magnify(key === "-" ? 0.8 : 1.25);
        return;
      }
      if (e.ctrlKey || e.metaKey) {
        if (
          o?.type === "textbox" &&
          ["B", "I", "U"].includes(key) &&
          !e.altKey &&
          !e.shiftKey
        ) {
          e.preventDefault();
          change(
            textToggle(o, { B: "Bold", I: "Italic", U: "Underline" }[key]),
          );
          return;
        }
        if (e.code === "Semicolon") {
          e.preventDefault();
          if (guides.length) {
            const hidden = !guides.every((g) => g.hidden);
            changeGuides(guides.map((g) => ({ ...g, hidden })));
          }
          return;
        }
        if (key === "G") {
          e.preventDefault();
          if (e.shiftKey) ungroupItems();
          else groupItems();
          return;
        }
        if (key === "A") {
          e.preventDefault();
          selectItems(objects().filter((l) => l.visible && !l.backdrop));
          return;
        }

        if (["z", "y", "o"].includes(e.key.toLowerCase())) {
          e.preventDefault();
          if (key === "O") pick(false);
          else historyMove(e.key === "z" && !e.shiftKey);
        }
      } else if (!e.altKey) {
        const t = Object.keys(keys).find((t) => keys[t] === key);
        if (t) panel(t);
        else
          ({
            V: () => panel("Adjust"),
            H: () => P((h) => !h),
            R: () => modal("Resize"),
            G: () =>
              img
                ? D("Remove background")
                : notify("Select a photo layer first"),
            M: () => D("Theme"),
            X: () => D("Export"),
            P: () => D("Print sheet"),
            0: fit,
            1: () => Z(1),
            "?": () => D("Shortcuts"),
          })[key]?.();
      }
    };
  });
  useEffect(() => {
    canvas.setDimensions(
      { width: W * zoom + "px", height: H * zoom + "px" },
      { cssOnly: true },
    );
    zoomLevel = zoom;
    objects().forEach(controls);
    canvas.requestRenderAll();
    canvas.calcOffset();
  }, [zoom, W, H, loading]);
  function saveLocal(returnHome = false) {
    run(async () => {
      const saved = await persist();
      if (!saved) {
        if (
          !returnHome ||
          !window.confirm(
            "Local saving failed. Leave for Home and discard unsaved changes? Cancel to stay and download a copy.",
          )
        )
          return;
      }
      D("");
      if (returnHome) {
        clearTimeout(timer);
        id = null;
        setHome(true);
      } else
        notify("Saved locally. Find this project in Home → Recent projects.");
    });
  }
  function downloadProject() {
    run(async () => {
      // Flush the pending autosave before a download can be followed by a reload.
      // A failed local write still leaves the portable backup available.
      const doc = documentData();
      await persist(doc);
      const link = URL.createObjectURL(
        new Blob([JSON.stringify(doc)], { type: "application/json" }),
      );
      save(link, title + ".ricreates");
      setTimeout(() => URL.revokeObjectURL(link), 10000);
      D("");
    });
  }
  function output(indices) {
    run(async () => {
      const [blob, ext] = await exportPages(
        indices,
        format,
        quality,
        async (i) => {
          if (i === active) return canvas.toCanvasElement();
          const doc = { ...pages[i], title };
          const layers = await loadLayers(doc);
          const offscreen = new StaticCanvas(null, {
            width: doc.W,
            height: doc.H,
            enableRetinaScaling: false,
            renderOnAddRemove: false,
            backgroundColor:
              typeof doc.background === "string" ? doc.background : "",
          });
          try {
            offscreen.add(...layers);
            return offscreen.toCanvasElement();
          } finally {
            await offscreen.dispose();
          }
        },
      );
      const url = URL.createObjectURL(blob);
      save(url, title + "." + ext);
      setTimeout(() => URL.revokeObjectURL(url), 60000);
      D("");
    });
  }
  const [w, h] = size,
    [x, y] = pos;
  const sizing = (
    <>
      {dialog === "Resize" && valid(w, h) && (
        <canvas
          aria-label="Resize preview"
          style={{
            display: "block",
            margin: "0 auto 12px",
            background: "#888",
          }}
          ref={(el) => {
            if (!el) return;
            const ratio = Math.min(300 / w, 140 / h);
            el.width = Math.max(1, Math.round(w * ratio));
            el.height = Math.max(1, Math.round(h * ratio));
            const scale =
              mode === "Crop"
                ? 1
                : mode === "Fit"
                  ? Math.min(w / W, h / H)
                  : Math.max(w / W, h / H);
            const ctx = el.getContext("2d");
            if (canvas.backgroundColor) {
              ctx.fillStyle = canvas.backgroundColor;
              ctx.fillRect(0, 0, el.width, el.height);
            }
            ctx.scale(el.width / w, el.height / h);
            ctx.drawImage(
              canvas.lowerCanvasEl,
              ((w - W * scale) * x) / 100,
              ((h - H * scale) * y) / 100,
              W * scale,
              H * scale,
            );
          }}
        />
      )}
      <label>Photo preset</label>
      <select
        value={Object.keys(sizes).find((k) => sizes[k] === size) || ""}
        onChange={(e) => S(sizes[e.target.value] || [W, H])}
      >
        <option value="">Custom pixels</option>
        {Object.entries(sizes).map(([k, v]) => (
          <option key={k} value={k}>
            {k} ({v.join(" × ")})
          </option>
        ))}
      </select>
      <div className="row">
        {["Width", "Height"].map((k, j) => (
          <label key={k}>
            {k} (px)
            <input
              type="number"
              min="1"
              value={size[j] || ""}
              onChange={(e) =>
                S(j ? [w, +e.target.value] : [+e.target.value, h])
              }
            />
          </label>
        ))}
      </div>
      {dialog === "New document" && (
        <CanvasFill value={fill} onChange={setFill} />
      )}
      {dialog !== "New document" && (
        <>
          <label>Placement</label>
          <select value={mode} onChange={(e) => F(e.target.value)}>
            {["Fill", "Fit", "Crop"].map((k) => (
              <option key={k}>{k}</option>
            ))}
          </select>
          <Slider
            name="Horizontal"
            min={0}
            value={x}
            onChange={(n) => A([n, y])}
          />
          <Slider
            name="Vertical"
            min={0}
            value={y}
            onChange={(n) => A([x, n])}
          />
          <p>
            Fill trims edges. Fit adds space. Crop keeps the original scale.
            Physical sizes assume 300 ppi. Check your destination’s
            requirements.
          </p>
        </>
      )}
      <button
        className="solid wide"
        onClick={() => {
          if (!valid(w, h))
            return notify(
              "Invalid size. Maximum 32 MP and 10,000 px per side.",
            );
          if (dialog === "New document") {
            start(w, h);
            return;
          } else resize(w, h, mode, x, y);
          D("");
          panel("Adjust");
        }}
      >
        <Check />
        Apply size
      </button>
    </>
  );
  const ink = (
    <label>
      Color
      <input
        type="color"
        value={color}
        onChange={(e) => {
          C(e.target.value);
          if (
            selected() &&
            !(o instanceof Group) &&
            !img &&
            !["Draw", "Select"].includes(tool)
          )
            change(
              o.type === "path" && !o.fill
                ? { stroke: e.target.value }
                : { fill: e.target.value },
            );
        }}
      />
    </label>
  );
  const unavailable = (
    <>
      <p>Select a photo layer to edit.</p>
      <button onClick={() => panel("Layers")}>
        <Layers />
        View layers
      </button>
    </>
  );
  const cropScale =
    mode === "Crop"
      ? 1
      : mode === "Fit"
        ? Math.min(w / W, h / H)
        : Math.max(w / W, h / H);
  return (
    <main data-theme={theme} className={collapsed ? "collapsed" : ""}>
      <Hints />
      {home && (
        <Home
          saving={saving}
          fill={fill}
          setFill={setFill}
          modal={modal}
          pick={pick}
          start={start}
          notify={notify}
          resume={(doc, key) =>
            run(async () => {
              await resume(doc, key);
            })
          }
        />
      )}
      <header inert={home}>
        <button
          className="brand"
          aria-label="Home"
          title="Save locally and return home"
          onClick={() => saveLocal(true)}
        >
          <img width="30" src="/icon.svg" />
          <span>Ricreates</span>
          <strong className="homeLabel">
            <House />
            Home
          </strong>
        </button>
        <Apps />
        <button onClick={() => D("File")}>
          File
          <ChevronDown />
        </button>
        <i />
        <Icon
          icon={Undo2}
          label="Undo"
          disabled={past.length < 2}
          onClick={() => historyMove(true)}
        />
        <Icon
          icon={Redo2}
          label="Redo"
          disabled={!future.length}
          onClick={() => historyMove(false)}
        />
        <button className="name" onClick={() => D("Rename")}>
          <span>{title}</span>
          <Pencil />
        </button>
        <div className="push" />
        <Icon
          icon={Keyboard}
          label="Shortcuts"
          onClick={() => D("Shortcuts")}
        />
        <Icon icon={Palette} label="Theme" onClick={() => D("Theme")} />
        <Icon
          icon={Printer}
          label="Print sheet"
          className="printer"
          onClick={() => D("Print sheet")}
        />
        <i />
        <button
          className="outline"
          onClick={() => D("Save project")}
          aria-label="Save project"
          title="Save locally or download a .ricreates copy"
        >
          <Save />
          <span>Save project</span>
        </button>
        <button className="solid" onClick={() => D("Export")}>
          <Download />
          Export
        </button>
      </header>
      <nav inert={home}>
        {Object.entries(tools).map(([t, I]) => (
          <React.Fragment key={t}>
            {t === "Text" && <hr />}
            <button
              title={t + " (" + keys[t] + ")"}
              className={tool === t && !collapsed ? "active" : ""}
              onClick={() => panel(t)}
            >
              <I />
              {t}
            </button>
          </React.Fragment>
        ))}
        <div className="push" />
        <Icon
          icon={FolderOpen}
          label="Open photo or project"
          onClick={() => pick(false)}
        />
      </nav>
      <section
        inert={home}
        onPointerDownCapture={(e) => {
          if (
            e.target.closest(
              ".board,.guideOverlay,button,input,select,label",
            ) ||
            hand
          )
            return;
          canvas.discardActiveObject();
          canvas.requestRenderAll();
          setPoints([]);
        }}
      >
        <div className="bar">
          <Icon
            icon={MousePointer2}
            label="Move layer"
            className={!hand && tool !== "Draw" ? "active" : ""}
            onClick={() => {
              P(false);
              if (["Draw", "Select"].includes(tool)) panel("Adjust");
            }}
          />
          <Icon
            icon={Hand}
            label="Pan"
            className={hand ? "active" : ""}
            onClick={() => P(!hand)}
          />
          <i />
          <Icon
            icon={Ruler}
            label="Rulers"
            aria-pressed={rulers}
            className={rulers ? "active" : ""}
            onClick={toggleRulers}
          />
          <Icon icon={Grid2X2} label="Guides" onClick={() => D("Guides")} />
          <button
            aria-label="Canvas background"
            title="Choose a color or transparent background"
            onClick={() => D("Canvas background")}
          >
            <span
              className="canvasChip"
              style={{ background: canvas?.backgroundColor || undefined }}
            />
            <span className="canvasLabel">Background</span>
          </button>
          <button onClick={() => modal("Resize")}>
            <Scaling />
            Resize
          </button>
          <i />
          <button disabled={!img} onClick={() => D("Remove background")}>
            <Sparkles />
            Remove BG
          </button>
          <i />
          <Icon
            icon={SquareSplitHorizontal}
            label="Hold to compare original"
            disabled={!img}
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId);
              const { width, height } = img;
              img.setElement(img.base);
              img.set({ width, height });
              canvas.requestRenderAll();
            }}
            onLostPointerCapture={() => img && grade(img, img.grade)}
          />
          {collapsed && (
            <Icon
              icon={PanelRight}
              label="Show tools"
              onClick={() => K(false)}
            />
          )}
        </div>
        <div className={"stage" + (rulers ? " ruled" : "")}>
          <div
            className="view"
            onPointerDown={(e) => {
              if (hand) {
                e.currentTarget.setPointerCapture(e.pointerId);
                e.currentTarget.style.cursor = "grabbing";
              }
            }}
            onPointerMove={(e) => {
              if (hand && e.buttons)
                view().scrollBy(-e.movementX, -e.movementY);
            }}
            onPointerUp={() => (view().style.cursor = "")}
            style={{ cursor: hand ? "grab" : "" }}
          >
            <div
              className="board"
              style={{ pointerEvents: hand ? "none" : "auto" }}
            >
              <canvas id="art" />
              <div className="snapGuides" aria-hidden="true">
                <span hidden />
                <span hidden />
              </div>
              {tool === "Select" && img && (
                <Outline
                  w={W}
                  h={H}
                  points={points}
                  set={setPoints}
                  mode={selection}
                />
              )}
              {tool === "Crop" && !dialog && valid(w, h) && (
                <div
                  className="crop"
                  style={{
                    width: (w / cropScale) * zoom,
                    height: (h / cropScale) * zoom,
                    left: ((W - w / cropScale) * zoom * x) / 100,
                    top: ((H - h / cropScale) * zoom * y) / 100,
                  }}
                />
              )}
            </div>
          </div>
          <GuideOverlay
            rulers={rulers}
            guides={guides}
            change={changeGuides}
            w={W}
            h={H}
            disabled={hand || tool === "Draw" || tool === "Select"}
            manage={() => D("Guides")}
          />
        </div>
        <div className="pages">
          {pages.map((_, i) => (
            <button
              key={i}
              className={i === active ? "active" : ""}
              onClick={() => {
                if (i !== active) switchPage(i);
              }}
            >
              Page {i + 1}
            </button>
          ))}
          <button onClick={() => switchPage(pages.length, "add")}>
            <Plus />
            Add page
          </button>
          <Icon
            label="Duplicate page"
            icon={Copy}
            onClick={() => switchPage(active + 1, "copy")}
          />
          <Icon
            label="Delete page"
            disabled={pages.length < 2}
            icon={Trash2}
            onClick={() => {
              if (confirm("Delete this page?"))
                switchPage(Math.min(active, pages.length - 2), "delete");
            }}
          />
        </div>
        <footer>
          <span>
            {W} × {H} px
          </span>
          <div className="zoom">
            <Icon label="Zoom out" icon={Minus} onClick={() => magnify(0.8)} />
            <button onClick={() => Z(1)}>{Math.round(zoom * 100)}%</button>
            <Icon label="Zoom in" icon={Plus} onClick={() => magnify(1.25)} />
            <i />
            <Icon label="Fit to screen" icon={Scan} onClick={fit} />
          </div>
          <span title="Photos are processed locally">
            <LockKeyhole />
            On device
          </span>
        </footer>
      </section>
      <aside inert={home}>
        <div className="heading">
          <h2>{tool}</h2>
          <div className="push" />
          {tool === "Adjust" && (
            <button
              onClick={() => {
                if (img) {
                  grade(img, {});
                  commit();
                }
              }}
            >
              <RotateCcw />
              Reset
            </button>
          )}
          <Icon label="Hide panel" icon={PanelRight} onClick={() => K(true)} />
        </div>
        <div className="scroll">
          {(o || clipboard) && (
            <div className="selectionActions">
              {o?.type === "textbox" && tool !== "Text" && (
                <button onClick={() => panel("Text")}>
                  <Type />
                  Format text
                </button>
              )}
              {o instanceof ActiveSelection && (
                <button className="solid" onClick={groupItems}>
                  Group
                </button>
              )}
              {o instanceof Group && !(o instanceof ActiveSelection) && (
                <button className="solid" onClick={ungroupItems}>
                  Ungroup
                </button>
              )}
              {o && (
                <button
                  onClick={() => {
                    copyItems();
                    navigator.clipboard
                      ?.writeText("Ricreates layers")
                      .catch(() =>
                        notify(
                          "Use Paste in the editor to insert copied layers.",
                        ),
                      );
                  }}
                >
                  <Copy />
                  Copy
                </button>
              )}
              {clipboard && <button onClick={() => pasteItems()}>Paste</button>}
              {o instanceof ActiveSelection && (
                <Icon label="Delete selected" icon={Trash2} onClick={remove} />
              )}
            </div>
          )}
          {o && (
            <Arrange
              count={o instanceof ActiveSelection ? o.size() : 1}
              apply={arrangeSelection}
            />
          )}
          {tool === "Layers" && (
            <p>
              Drag over objects on the canvas or Shift-click to select multiple
              layers.
            </p>
          )}
          {tool === "Adjust" && img && (
            <Tones img={img} update={(g) => grade(img, g)} commit={commit} />
          )}
          {tool === "Adjust" &&
            (img
              ? Object.entries(groups).map(([g, items]) => (
                  <details open key={g}>
                    <summary>
                      {g}
                      <ChevronDown />
                    </summary>
                    {Object.entries(items).map(([key, I]) => (
                      <Slider
                        key={key}
                        icon={I}
                        name={key}
                        value={img.grade[key] || 0}
                        min={g === "Effects" ? 0 : -100}
                        onChange={(val) =>
                          grade(img, { ...img.grade, [key]: val })
                        }
                        onEnd={commit}
                      />
                    ))}
                  </details>
                ))
              : unavailable)}
          {tool === "Filters" &&
            (img ? (
              <div className="grid">
                {Object.entries(looks).map(([k, g]) => (
                  <button
                    key={k}
                    className={
                      JSON.stringify(img.grade) === JSON.stringify(g)
                        ? "active"
                        : ""
                    }
                    onClick={() => {
                      grade(img, g);
                      commit();
                    }}
                  >
                    <canvas
                      width="140"
                      height="96"
                      ref={(el) => {
                        if (el) {
                          let ctx = surface(140, 96);
                          ctx.drawImage(img.base, 0, 0, 140, 96);
                          el.getContext("2d").drawImage(
                            paint(ctx.canvas, g),
                            0,
                            0,
                          );
                        }
                      }}
                    />
                    {k}
                  </button>
                ))}
              </div>
            ) : (
              unavailable
            ))}
          {tool === "Crop" && (
            <>
              {img && (
                <button className="solid wide" onClick={() => D("Crop photo")}>
                  Crop photo
                </button>
              )}
              <h3>Canvas size</h3>
              {sizing}
              <hr />
              {o && (
                <>
                  <button
                    onClick={() => {
                      o.rotate(o.angle + 90);
                      commit();
                    }}
                  >
                    <RotateCw />
                    Rotate layer
                  </button>
                  <button onClick={() => change({ flipX: !o.flipX })}>
                    <FlipHorizontal />
                    Flip layer
                  </button>
                </>
              )}
            </>
          )}
          {tool === "Uploads" && (
            <>
              <button className="solid wide" onClick={() => pick(true)}>
                <ImagePlus />
                Add image layer
              </button>
              <button className="outline wide" onClick={() => pick(false)}>
                <FolderOpen />
                Open photo or project
              </button>
              <p>
                Paste or drop photos here. Click an upload to add another copy
                on any page.
              </p>
              <div className="uploads">
                {uploads.map(({ src, name }, i) => (
                  <button
                    key={i}
                    title={"Add " + name}
                    onClick={() =>
                      run(async () => {
                        const pic = await picture(src);
                        pic.scale(
                          Math.min(
                            (W * 0.75) / pic.width,
                            (H * 0.75) / pic.height,
                            1,
                          ),
                        );
                        loading = false;
                        add(pic, name);
                      })
                    }
                  >
                    <img src={src} alt={name} />
                  </button>
                ))}
              </div>
            </>
          )}
          {tool === "Draw" && (
            <>
              {ink}
              <Slider
                name="Brush size"
                min={1}
                max={150}
                value={brush}
                onChange={B}
              />
              <button onClick={() => panel("Layers")}>Finish drawing</button>
            </>
          )}
          {tool === "Text" && (
            <TextTools
              text={o?.type === "textbox" ? o : null}
              customFonts={projectFonts}
              importFont={(file) =>
                run(async () => {
                  const entry = await uploadFont(file);
                  if (!projectFonts.some((f) => f.family === entry.family))
                    projectFonts = [...projectFonts, entry];
                  if (o?.type === "textbox" && selected() === o) {
                    if (o.isEditing) o.exitEditing();
                    o.set({ fontFamily: entry.family });
                    o.setCoords();
                    loading = false;
                    commit();
                  } else schedule();
                  notify(entry.name + " added to this project");
                })
              }
              color={color}
              setColor={C}
              maxSize={Math.max(300, W / 2)}
              finish={commit}
              change={(p, live) => {
                if (selected() !== o) return;
                if (o.isEditing) o.exitEditing();
                o.set(p);
                o.syncEffect();
                if ("bend" in p) o.initDimensions();
                o.setCoords();
                if (live) {
                  canvas.requestRenderAll();
                  refresh();
                } else commit();
              }}
              create={async (text, fontFamily, scale, fontWeight) => {
                await loadFont(fontFamily);
                const t = new StudioText(text, {
                  width: W * 0.75,
                  fontSize: Math.max(1, Math.round(Math.min(W, H * 2) * scale)),
                  fontFamily,
                  fontWeight,
                  fill: color,
                  textAlign: "center",
                });
                add(t, "Text");
                t.enterEditing();
                t.selectAll();
              }}
            />
          )}
          {tool === "Shapes" && (
            <>
              {ink}
              <div className="grid shapes">
                {Object.entries(paths).map(([name, path]) => (
                  <button
                    key={name}
                    onClick={() => {
                      let shape = new Path(path, {
                        fill: color,
                        strokeWidth: 0,
                      });
                      shape.scaleToWidth(Math.min(W, H) / 3);
                      add(shape, name);
                    }}
                  >
                    <svg
                      viewBox="-4 -4 108 108"
                      width="38"
                      height="38"
                      fill="currentColor"
                    >
                      <path d={path} />
                    </svg>
                    {name}
                  </button>
                ))}
              </div>
              {[Rect, Ellipse, Triangle].map((Shape, j) => {
                let name = ["Rectangle", "Circle", "Triangle"][j],
                  r = Math.min(W, H) / 6;
                return (
                  <button
                    className="outline wide"
                    key={name}
                    onClick={() =>
                      add(
                        new Shape({
                          ...(j === 1
                            ? { rx: r, ry: r }
                            : { width: r * 2, height: r * 2 }),
                          fill: color,
                        }),
                        name,
                      )
                    }
                  >
                    <Plus />
                    {name}
                  </button>
                );
              })}
            </>
          )}
          {tool === "Attire" && (
            <Attire
              selected={o}
              choose={applyAttire}
              removeBackground={photoTarget ? removeIDBackground : undefined}
              upload={() => {
                const file = document.createElement("input");
                file.type = "file";
                file.accept = "image/*";
                file.onchange = async () => {
                  await openFile(file.files[0]);
                  panel("Attire");
                };
                file.click();
              }}
              resize={cropID}
              color={idColor}
              setColor={setIdColor}
              sizes={sizes}
              print={() => D("Print sheet")}
              fit={() =>
                run(async () => {
                  await fitPortrait(o);
                  loading = false;
                  commit();
                })
              }
              adjust={(p) => {
                o.set(p);
                o.setCoords();
                canvas.requestRenderAll();
                refresh();
              }}
              commit={commit}
              Slider={Slider}
              w={W}
              h={H}
            />
          )}
          {tool === "Enhance" &&
            (photoTarget ? (
              <>
                <p>
                  Enhance {photoTarget.label || "photo"} from its original
                  pixels. Text and other layers stay editable.
                </p>
                <Slider
                  name="Sharpness"
                  value={amount}
                  min={0}
                  onChange={setAmount}
                />
                <Slider
                  name="Noise reduction"
                  value={noise}
                  min={0}
                  onChange={setNoise}
                />
                <button className="solid wide" onClick={() => enhancePhoto(1)}>
                  Enhance photo
                </button>
                <button
                  className="outline wide"
                  onClick={() => {
                    const { sharpness, noise, ...rest } = photoTarget.grade;
                    grade(photoTarget, rest);
                    commit();
                  }}
                >
                  Reset detail
                </button>
                <hr />
                <h3>Upscale page</h3>
                <select
                  aria-label="Resolution"
                  value={factor}
                  onChange={(e) => setFactor(+e.target.value)}
                >
                  {[1.5, 2, 3, 4].map((f) => (
                    <option key={f} value={f}>
                      {f}× · {Math.round(W * f)} × {Math.round(H * f)} px
                    </option>
                  ))}
                </select>
                {valid(Math.round(W * factor), Math.round(H * factor)) ? (
                  <button
                    className="outline wide"
                    onClick={() => enhancePhoto(factor)}
                  >
                    Enhance resolution
                  </button>
                ) : (
                  <p>
                    Choose a smaller scale. Maximum 32 MP and 10,000 px per
                    side.
                  </p>
                )}
                <p>
                  Applies the detail settings and resizes all layers. Upscaling
                  cannot restore missing detail.
                </p>
              </>
            ) : (
              unavailable
            ))}
          {tool === "Select" &&
            (img ? (
              <>
                <p>
                  Draw around a person or object on the active photo. Copy the
                  area as drawn, or isolate the main subject inside it.
                </p>
                <div className="row">
                  {["Lasso", "Rectangle"].map((k) => (
                    <button
                      key={k}
                      className={selection === k ? "active" : "outline"}
                      onClick={() => {
                        setSelection(k);
                        setPoints([]);
                      }}
                    >
                      {k}
                    </button>
                  ))}
                </div>
                {[true, false].map((auto) => (
                  <button
                    key={String(auto)}
                    className={auto ? "solid wide" : "outline wide"}
                    disabled={points.length < 3}
                    onClick={() =>
                      run(async () => {
                        const { x, y, url } = await extract(img, points, auto),
                          pic = await picture(url);
                        pic.set({
                          left: x + pic.width / 2,
                          top: y + pic.height / 2,
                        });
                        pic.label = auto ? "Subject" : "Selection";
                        canvas.add(pic);
                        canvas.setActiveObject(pic);
                        img.visible = false;
                        loading = false;
                        commit();
                        panel("Layers");
                      })
                    }
                  >
                    {auto ? "Isolate subject" : "Copy selection"}
                  </button>
                ))}
                <button onClick={() => setPoints([])}>Clear selection</button>
                <p>
                  The original photo will be hidden. Use the eye in Layers to
                  show it again.
                </p>
              </>
            ) : (
              unavailable
            ))}
          {tool === "Layers" && (
            <>
              <button className="outline wide" onClick={() => pick(true)}>
                <ImagePlus />
                Add image
              </button>
              {objects()
                .reverse()
                .map((l, j) => (
                  <div
                    key={j}
                    draggable
                    title="Drag to reorder layers"
                    onDragStart={(e) =>
                      e.dataTransfer.setData(
                        "application/x-layer",
                        String(objects().indexOf(l)),
                      )
                    }
                    onDragOver={(e) => {
                      e.preventDefault();
                      e.currentTarget.classList.add("over");
                    }}
                    onDragLeave={(e) =>
                      e.currentTarget.classList.remove("over")
                    }
                    onDrop={(e) => {
                      e.currentTarget.classList.remove("over");
                      const n = e.dataTransfer.getData("application/x-layer");
                      if (n === "") return;
                      e.preventDefault();
                      e.stopPropagation();
                      const moved = objects()[Number(n)];
                      if (moved) {
                        canvas.moveObjectTo(moved, objects().indexOf(l));
                        canvas.setActiveObject(moved);
                        commit();
                      }
                    }}
                    className={
                      "row layer " +
                      (canvas?.getActiveObjects().includes(l) ? "active" : "")
                    }
                  >
                    <button
                      onClick={(e) => {
                        const chosen = selectionItems();
                        selectItems(
                          e.shiftKey
                            ? objects().filter((item) =>
                                item === l
                                  ? !chosen.includes(l)
                                  : chosen.includes(item),
                              )
                            : [l],
                        );
                      }}
                    >
                      {l.base ? <img src={l.srcData} /> : <Layers />}
                      <span>{l.text || l.label}</span>
                    </button>
                    <Icon
                      label="Toggle visibility"
                      icon={l.visible ? Eye : EyeOff}
                      onClick={() => {
                        l.visible = !l.visible;
                        canvas.discardActiveObject();
                        commit();
                      }}
                    />
                  </div>
                ))}
              {o && !(o instanceof ActiveSelection) && (
                <>
                  <div className="row">
                    <Icon
                      icon={ArrowUp}
                      label="Move up"
                      onClick={() => {
                        canvas.bringObjectForward(o);
                        commit();
                      }}
                    />
                    <Icon
                      icon={ArrowDown}
                      label="Move down"
                      onClick={() => {
                        canvas.sendObjectBackwards(o);
                        commit();
                      }}
                    />
                    <Icon
                      icon={Copy}
                      label="Duplicate"
                      onClick={() =>
                        pasteItems(
                          { layers: selectionItems().map(layerData) },
                          true,
                        )
                      }
                    />
                    <Icon icon={Trash2} label="Delete layer" onClick={remove} />
                  </div>
                  <button
                    onClick={() => {
                      canvas.centerObject(o);
                      commit();
                    }}
                  >
                    Center layer
                  </button>
                  <label>
                    Blend mode
                    <select
                      value={o.globalCompositeOperation}
                      onChange={(e) =>
                        change({ globalCompositeOperation: e.target.value })
                      }
                    >
                      {[
                        "source-over",
                        "multiply",
                        "screen",
                        "overlay",
                        "darken",
                        "lighten",
                        "difference",
                        "soft-light",
                        "color-burn",
                        "luminosity",
                      ].map((v) => (
                        <option key={v} value={v}>
                          {v === "source-over" ? "Normal" : v}
                        </option>
                      ))}
                    </select>
                  </label>
                  <Slider
                    name="Opacity"
                    min={0}
                    value={Math.round(o.opacity * 100)}
                    onChange={(n) => {
                      o.set("opacity", n / 100);
                      canvas.requestRenderAll();
                      refresh();
                    }}
                    onEnd={commit}
                  />
                </>
              )}
              <hr />
              <h3>Canvas background</h3>
              <Background
                value={backgroundValue()}
                load={loadBackdrop}
                onChange={(choice) => {
                  setBackdrop(choice);
                  commit();
                }}
              />
            </>
          )}
        </div>
      </aside>
      {dialog && (
        <div
          className="shade"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget && dialog !== "Refine edges")
              D("");
          }}
        >
          <article
            role="dialog"
            aria-modal="true"
            aria-label={dialog}
            className={
              dialog === "Crop photo"
                ? "cropDialog"
                : dialog === "Print sheet"
                  ? "sheetDialog"
                  : dialog === "Refine edges"
                    ? "refine"
                    : ""
            }
          >
            <div className="row">
              <h2>{dialog}</h2>
              <Icon icon={X} label="Close" onClick={() => D("")} />
            </div>
            {dialog === "Guides" && (
              <GuidePanel
                guides={guides}
                change={changeGuides}
                rulers={rulers}
                toggle={toggleRulers}
                w={W}
                h={H}
              />
            )}
            {dialog === "Canvas background" && (
              <>
                <Background
                  value={backgroundValue()}
                  load={loadBackdrop}
                  onChange={(choice) => {
                    setBackdrop(choice);
                    commit();
                  }}
                />
                <p>
                  Choose Transparent to keep the checkerboard area clear in PNG
                  or WebP exports. A photo layer can cover the background.
                </p>
                <button className="solid" onClick={() => D("")}>
                  Done
                </button>
              </>
            )}
            {dialog === "Refine edges" && img && (
              <Refine
                img={img}
                Slider={Slider}
                cancel={() => D("")}
                background={backgroundValue()}
                load={loadBackdrop}
                apply={(url, choice) =>
                  replaceCutout(url ? () => url : null, false, choice)
                }
              />
            )}
            {dialog === "Print sheet" && (
              <PrintSheet canvas={canvas} title={title} />
            )}
            {dialog === "Save project" && (
              <>
                <div className="saveSummary">
                  <strong>{title}</strong>
                  <small>
                    {pages.length} {pages.length === 1 ? "page" : "pages"} ·
                    Includes layers and edit history
                  </small>
                </div>
                <p>
                  Ricreates autosaves in this browser. Open{" "}
                  <bdi>Home → Recent projects</bdi> to continue editing.
                </p>
                <button autoFocus className="solid" onClick={() => saveLocal()}>
                  <HardDrive />
                  Save locally
                </button>
                <hr />
                <p>
                  Keep an editable backup or move your project to another
                  device.
                </p>
                <button className="outline" onClick={downloadProject}>
                  <Download />
                  Download .ricreates
                </button>
              </>
            )}
            {dialog === "File" && (
              <>
                <button onClick={() => saveLocal(true)}>
                  <House />
                  Back to Home
                </button>
                <button onClick={() => modal("New document")}>
                  <FilePlus />
                  New document
                </button>
                <button onClick={() => pick(false)}>
                  <FolderOpen />
                  Open photo or project
                </button>
                <button onClick={() => pick(true)}>
                  <ImagePlus />
                  Add image layer
                </button>
                <button onClick={() => D("Save project")}>
                  <Save />
                  Save project
                </button>
                <button onClick={() => D("Export")}>
                  <FileImage />
                  Export pages
                </button>
                <button onClick={() => D("Print sheet")}>
                  <Printer />
                  Print sheet
                </button>
              </>
            )}
            {dialog === "Crop photo" && img && (
              <CropPhoto
                img={img}
                apply={(p) => {
                  change(p);
                  D("");
                }}
              />
            )}
            {dialog === "Settings" && (
              <p>
                Choose a color theme for your workspace. Projects autosave in
                this browser. Download a .ricreates file to keep a backup.
              </p>
            )}
            {["Settings", "Theme"].includes(dialog) &&
              themes.map((t) => (
                <button
                  key={t}
                  onClick={() => {
                    setTheme(t);
                    localStorage.theme = t;
                  }}
                >
                  <b data-theme={t} />
                  {t}
                  {theme === t && <Check />}
                </button>
              ))}
            {dialog === "Rename" && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  title = e.target.elements.doc.value.trim() || "Untitled";
                  schedule();
                  D("");
                }}
              >
                <input autoFocus name="doc" defaultValue={title} />
                <button className="solid wide">Rename</button>
              </form>
            )}
            {["Resize", "New document"].includes(dialog) && sizing}
            {dialog === "Export" && (
              <>
                <p>
                  {title} · Page {active + 1} · {W} × {H} pixels
                </p>
                <select
                  aria-label="Export format"
                  value={format}
                  onChange={(e) => E(e.target.value)}
                >
                  {["PNG", "JPEG", "WebP", "PDF"].map((k) => (
                    <option key={k}>{k}</option>
                  ))}
                </select>
                {["JPEG", "WebP"].includes(format) && (
                  <Slider name="Quality" min={1} value={quality} onChange={Q} />
                )}
                <PagePicker
                  pages={pages.map((p, i) => (i === active ? { W, H } : p))}
                  active={active}
                  format={format}
                  output={output}
                />
                <button className="outline" onClick={() => D("Print sheet")}>
                  <Printer />
                  Print sheet
                </button>
              </>
            )}
            {dialog === "Shortcuts" &&
              Object.entries(shortcuts).map(([k, v]) => (
                <div className="row" key={k}>
                  {k}
                  <kbd>{v}</kbd>
                </div>
              ))}
            {dialog === "Remove background" && img && (
              <>
                <p>
                  Use Auto for products, animals and other subjects. Portrait is
                  tuned for people. Color matching removes pixels similar to the
                  top-left corner.
                </p>
                <button className="outline" onClick={() => D("Refine edges")}>
                  <Brush />
                  Erase &amp; restore
                </button>
                {[-1, 0, tol].map((n, j) => (
                  <React.Fragment key={j}>
                    {j === 2 && (
                      <Slider
                        name="Color tolerance"
                        value={tol}
                        min={1}
                        max={250}
                        onChange={L}
                      />
                    )}
                    <button
                      className={j ? "outline" : "solid"}
                      onClick={() =>
                        replaceCutout(() => cut(img.base, n), true)
                      }
                    >
                      {j === 0
                        ? "Auto · Objects & animals"
                        : j === 2
                          ? "Remove matching color"
                          : "Remove portrait background"}
                    </button>
                  </React.Fragment>
                ))}
              </>
            )}
          </article>
        </div>
      )}
      {loading && <div className="shade">Processing on device…</div>}
      {message && <div className="toast">{message}</div>}
    </main>
  );
}
createRoot(document.getElementById("root")).render(<App />);
