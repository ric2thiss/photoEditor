import { keys, shortcuts, paths, Outline, extract, enhance } from "./extras";
import Refine from "./Refine";
import PrintSheet from "./PrintSheet";
import Background from "./Background";
import { Lasso, ScanSearch, Keyboard } from "lucide-react";
import React, { useState, useEffect } from "react";
import { createRoot } from "react-dom/client";
import {
  Canvas,
  FabricImage,
  Textbox,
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
  Text: Type,
  Shapes,
  Draw: Brush,
  Images: ImagePlus,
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
const themes = ["Dark", "Light", "Midnight", "Forest", "Plum"];
let canvas,
  W = 1800,
  H = 1200,
  title = "Alpine Retreat",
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
  selected = () => canvas?.getActiveObject(),
  current = () =>
    selected() ||
    objects().find((o) => o.visible && !o.backdrop) ||
    objects().find((o) => o.visible);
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
function snapshot() {
  return {
    mikasa: 1,
    title,
    W,
    H,
    background: canvas.backgroundColor,
    layers: objects().map((o) => {
      const props = {};
      for (const key of "left top width height scaleX scaleY angle flipX flipY opacity visible fill stroke strokeWidth fontFamily fontSize fontWeight textAlign text rx ry label".split(
        " ",
      ))
        if (o[key] != null) props[key] = o[key];
      return {
        type: o.type,
        props,
        path: o.path,
        src: o.srcData,
        backdrop: o.backdrop,
        original: o.original?.srcData,
        grade: o.grade,
      };
    }),
  };
}
function commit() {
  if (loading) return;
  past.push(snapshot());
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
  o.setElement(Object.keys(g).length ? paint(o.base, g) : o.base);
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
async function restore(doc) {
  if (
    (doc.mikasa ?? doc.forma) !== 1 ||
    !valid(doc.W, doc.H) ||
    typeof doc.title !== "string"
  )
    throw Error("Invalid Mikasa project");
  const layers = await Promise.all(
    doc.layers.map(async (l) => {
      const p = l.props;
      if (
        Object.entries(p).some(
          ([k, v]) =>
            !"left top width height scaleX scaleY angle flipX flipY opacity visible fill stroke strokeWidth fontFamily fontSize fontWeight textAlign text rx ry label"
              .split(" ")
              .includes(k) ||
            !["number", "boolean", "string"].includes(typeof v),
        )
      )
        throw Error("Invalid layer");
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
      if (l.type === "textbox") return new Textbox(p.text, p);
      if (l.type === "path") return new Path(l.path, p);
      const Shape = { rect: Rect, triangle: Triangle, ellipse: Ellipse }[
        l.type
      ];
      return new Shape(p);
    }),
  );
  canvas.clear();
  title = doc.title;
  canvas.backgroundColor =
    typeof doc.background === "string" ? doc.background : "";
  canvas.add(...layers);
  if (W !== doc.W || H !== doc.H) dimensions(doc.W, doc.H);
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
    await restore(from.at(back ? -2 : -1));
    to.push(from.pop());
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
    if (/\.(mikasa|forma|json)$/i.test(file.name)) {
      await restore(JSON.parse(await file.text()));
      fit();
    } else {
      let o = await picture(await read(file)),
        name = file.name.replace(/\.[^.]+$/, "");
      if (layer) {
        o.scale(Math.min((W * 0.75) / o.width, (H * 0.75) / o.height, 1));
        o.label = name;
        canvas.add(o);
        canvas.centerObject(o);
        canvas.setActiveObject(o);
      } else {
        if (!valid(o.width, o.height))
          throw Error("Maximum 32 megapixels and 10,000 px per side");
        canvas.clear();
        title = name;
        dimensions(o.width, o.height);
        o.label = "Background";
        canvas.add(o);
        canvas.centerObject(o);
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
  for (const o of objects()) {
    o.set({
      left: o.left * scale + ((w - W * scale) * x) / 100,
      top: o.top * scale + ((h - H * scale) * y) / 100,
      scaleX: o.scaleX * scale,
      scaleY: o.scaleY * scale,
    });
    o.setCoords();
  }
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
    [collapsed, K] = useState(false);
  refresh = () => draw((n) => n + 1);
  notify = (m) => {
    M(m);
    clearTimeout(window.toast);
    window.toast = setTimeout(() => M(""), 4000);
  };
  const o = current(),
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
    if (o) {
      canvas.remove(o);
      commit();
    }
  }
  function pick(layer) {
    let el = document.createElement("input");
    el.type = "file";
    el.accept = "image/*" + (layer ? "" : ",.mikasa,.forma,.json");
    el.onchange = () => {
      panel(layer ? "Layers" : "Adjust");
      openFile(el.files[0], layer);
    };
    el.click();
    D("");
  }
  useEffect(() => {
    canvas = new Canvas("art", {
      enableRetinaScaling: false,
      preserveObjectStacking: true,
      selection: false,
    });
    canvas.freeDrawingBrush = new PencilBrush(canvas);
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
      canvas.on(e, refresh);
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
    fetch("/Lakeside.jpg")
      .then((r) => r.blob())
      .then((b) =>
        openFile(new File([b], "Alpine Retreat.jpg", { type: "image/jpeg" })),
      );
    window.addEventListener("paste", (e) => {
      if (document.querySelector(".shade")) return;
      if (
        selected()?.isEditing ||
        e.target.matches?.("input:not([type=range]),textarea")
      )
        return;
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
        openFile(f);
      }
    };
  }, []);
  useEffect(() => {
    canvas.isDrawingMode = tool === "Draw" && !hand;
    Object.assign(canvas.freeDrawingBrush, { width: brush, color });
    canvas.selectionKey = null;
    window.onkeydown = (e) => {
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
      const key = e.key.toUpperCase();
      if (["+", "=", "-"].includes(key)) {
        e.preventDefault();
        magnify(key === "-" ? 0.8 : 1.25);
        return;
      }
      if (e.ctrlKey || e.metaKey) {
        if (["z", "y", "s", "o"].includes(e.key.toLowerCase())) {
          e.preventDefault();
          if (e.key === "s") project();
          else if (e.key === "o") pick(false);
          else historyMove(e.key === "z" && !e.shiftKey);
        }
      } else if (e.key === "Delete" && selected()) remove();
      else if (!e.altKey) {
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
    canvas.calcOffset();
  }, [zoom, W, H, loading]);
  function project() {
    const link = URL.createObjectURL(
      new Blob([JSON.stringify(snapshot())], { type: "application/json" }),
    );
    save(link, title + ".mikasa");
    setTimeout(() => URL.revokeObjectURL(link), 10000);
    D("");
  }
  function output() {
    canvas.discardActiveObject();
    const ctx = surface(W, H);
    if (format === "JPEG") {
      ctx.fillStyle = "white";
      ctx.fillRect(0, 0, W, H);
    }
    ctx.drawImage(canvas.toCanvasElement(), 0, 0);
    save(
      ctx.canvas.toDataURL("image/" + format.toLowerCase(), quality / 100),
      title + "." + format.toLowerCase(),
    );
    D("");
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
            canvas.clear();
            title = "Untitled";
            C("#202020");
            canvas.backgroundColor = "#ffffff";
            dimensions(w, h);
            commit();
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
          if (selected() && !img && !["Draw", "Select"].includes(tool))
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
      <header>
        <div className="brand">
          <svg width="30" height="30" viewBox="0 0 30 30" fill="currentColor">
            <path d="M1 26V4h5l9 12 9-12h5v22h-6V14l-8 11-8-11v12Z" />
          </svg>
          <span>
            Mikasa <small>Fine Arts Studio</small>
          </span>
        </div>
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
          onClick={project}
          title="Download editable project"
        >
          <Save />
          <span>Save project</span>
        </button>
        <button className="solid" onClick={() => D("Export")}>
          <Download />
          Export
        </button>
      </header>
      <nav>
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
      <section>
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
              img.setElement(img.base);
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
        <div
          className="view"
          onPointerDown={(e) => {
            if (hand) {
              e.currentTarget.setPointerCapture(e.pointerId);
              e.currentTarget.style.cursor = "grabbing";
            }
          }}
          onPointerMove={(e) => {
            if (hand && e.buttons) view().scrollBy(-e.movementX, -e.movementY);
          }}
          onPointerUp={() => (view().style.cursor = "")}
          style={{ cursor: hand ? "grab" : "" }}
        >
          <div
            className="board"
            style={{ pointerEvents: hand ? "none" : "auto" }}
          >
            <canvas id="art" />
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
      <aside>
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
          {tool === "Images" && (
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
                Paste a copied image to add a layer. Drop a file to open it as a
                document.
              </p>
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
            <>
              <button
                className="solid wide"
                onClick={() => {
                  let t = new Textbox("Your text", {
                    width: W * 0.6,
                    fontSize: W / 10,
                    fontFamily: "Arial",
                    fill: color,
                    textAlign: "center",
                  });
                  add(t, "Text");
                  t.enterEditing();
                  t.selectAll();
                }}
              >
                <Plus />
                Add text
              </button>
              {ink}
              {o?.type === "textbox" && (
                <>
                  <select
                    value={o.fontFamily}
                    onChange={(e) => change({ fontFamily: e.target.value })}
                  >
                    {[
                      "Arial",
                      "Georgia",
                      "Impact",
                      "Courier New",
                      "Verdana",
                    ].map((f) => (
                      <option key={f}>{f}</option>
                    ))}
                  </select>
                  <Slider
                    name="Font size"
                    value={o.fontSize}
                    min={1}
                    max={Math.max(300, W / 2)}
                    onChange={(n) => change({ fontSize: n })}
                  />
                  <button
                    className="outline"
                    onClick={() =>
                      change({
                        fontWeight: o.fontWeight === "bold" ? "normal" : "bold",
                      })
                    }
                  >
                    Bold
                  </button>
                </>
              )}
              <p>Double-click text on the canvas to edit it.</p>
            </>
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
          {tool === "Enhance" && (
            <>
              <p>
                Upscale and sharpen the visible canvas. Original layers stay
                hidden underneath the enhanced copy.
              </p>
              <label>Resolution</label>
              <select
                value={factor}
                onChange={(e) => setFactor(+e.target.value)}
              >
                {[1, 1.5, 2, 3, 4].map((f) => (
                  <option key={f} value={f}>
                    {f}× · {Math.round(W * f)} × {Math.round(H * f)} px
                  </option>
                ))}
              </select>
              <Slider
                name="Sharpness"
                value={amount}
                min={0}
                onChange={setAmount}
              />
              {!valid(Math.round(W * factor), Math.round(H * factor)) ? (
                <p>
                  Choose a smaller scale. Maximum 32 megapixels and 10,000 px
                  per side.
                </p>
              ) : (
                <button
                  className="wide solid"
                  onClick={() =>
                    run(async () => {
                      const w = Math.round(W * factor),
                        h = Math.round(H * factor);
                      await new Promise((resolve) => setTimeout(resolve, 50));
                      canvas.discardActiveObject();
                      const photo = await picture(
                        enhance(canvas.toCanvasElement(), w, h, amount),
                      );
                      resize(w, h, "Fill", 50, 50);
                      for (const layer of objects()) layer.visible = false;
                      loading = false;
                      add(photo, "Enhanced " + factor + "×");
                      panel("Layers");
                    })
                  }
                >
                  Enhance resolution
                </button>
              )}
            </>
          )}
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
                    className={"row layer " + (l === o ? "active" : "")}
                  >
                    <button
                      onClick={() => {
                        canvas.setActiveObject(l);
                        canvas.requestRenderAll();
                        refresh();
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
              {o && (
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
                      onClick={async () => {
                        const c = img
                          ? await picture(img.srcData)
                          : await o.clone();
                        if (img) {
                          c.original = img.original;
                          c.set(snapshot().layers[objects().indexOf(o)].props);
                          grade(c, img.grade);
                        }
                        c.set({ left: o.left + 15, top: o.top + 15 });
                        c.label = o.label;
                        canvas.add(c);
                        canvas.setActiveObject(c);
                        commit();
                      }}
                    />
                    <Icon icon={Trash2} label="Delete layer" onClick={remove} />
                  </div>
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
            className={
              dialog === "Print sheet"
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
            {dialog === "File" && (
              <>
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
                <button onClick={project}>
                  <Save />
                  Save project (.mikasa)
                </button>
                <button onClick={() => D("Export")}>
                  <FileImage />
                  Export image
                </button>
                <button onClick={() => D("Print sheet")}>
                  <Printer />
                  Print sheet
                </button>
              </>
            )}
            {dialog === "Theme" &&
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
                  commit();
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
                  {title} · {W} × {H} pixels
                </p>
                <select value={format} onChange={(e) => E(e.target.value)}>
                  {["PNG", "JPEG", "WebP"].map((k) => (
                    <option key={k}>{k}</option>
                  ))}
                </select>
                {format !== "PNG" && (
                  <Slider name="Quality" min={1} value={quality} onChange={Q} />
                )}
                <button className="solid" onClick={output}>
                  <Download />
                  Download {format}
                </button>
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
