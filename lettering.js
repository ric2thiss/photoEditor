import { Textbox, Shadow, Path } from "fabric";

const installed = new Map();
const limit = 12 * 1024 * 1024;
export async function registerFont(entry) {
  const { family, data, name } = entry;
  if (
    !/^RicFont[a-f0-9]{64}$/.test(family) ||
    typeof name !== "string" ||
    typeof data !== "string" ||
    data.length > (limit * 4) / 3
  )
    throw Error("Invalid project font");
  if (installed.get(family) === data) return;
  try {
    const bytes = Uint8Array.from(atob(data), (c) => c.charCodeAt(0));
    if ((await fontId(bytes)) !== family) throw Error();
    const face = await new FontFace(family, bytes).load();
    document.fonts.add(face);
    installed.set(family, data);
  } catch {
    throw Error(
      "Unable to read " + name + ". Use a valid TTF, OTF, WOFF or WOFF2 font.",
    );
  }
}
async function fontId(bytes) {
  const hash = new Uint8Array(await crypto.subtle.digest("SHA-256", bytes));
  return (
    "RicFont" +
    Array.from(hash, (b) => b.toString(16).padStart(2, "0")).join("")
  );
}
export async function uploadFont(file) {
  if (
    !/\.(ttf|otf|woff2?)$/i.test(file.name) ||
    !file.size ||
    file.size > limit
  )
    throw Error("Choose a TTF, OTF, WOFF or WOFF2 file up to 12 MB.");
  const bytes = new Uint8Array(await file.arrayBuffer());
  const data = await new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result.split(",")[1]);
    r.onerror = reject;
    r.readAsDataURL(file);
  });
  const entry = {
    name: file.name.replace(/\.[^.]+$/, ""),
    family: await fontId(bytes),
    data,
  };
  await registerFont(entry);
  return entry;
}

// Use Fabric's path glyph renderer only during drawing. The editable textbox
// keeps its normal cursor and wrapping, including inside groups.
const invisiblePath = new Path("M0 0 L1 1", { visible: false });
export class StudioText extends Textbox {
  static type = "Textbox";
  static cacheProperties = [
    ...Textbox.cacheProperties,
    "bend",
    "effect",
    "effectColor",
    "effectSize",
    "effectX",
    "effectY",
  ];
  static textLayoutProperties = [...Textbox.textLayoutProperties, "bend"];
  constructor(text, props) {
    super(text, props);
    this.syncEffect();
    this.on("editing:entered", () => {
      this.dirty = true;
    });
    this.on("editing:exited", () => {
      this.dirty = true;
      this.initDimensions();
      this.setCoords();
    });
  }
  syncEffect() {
    const active = ["Shadow", "Glow", "Neon"].includes(this.effect);
    const offset = this.effect === "Shadow";
    this.set(
      "shadow",
      active
        ? new Shadow({
            color: this.effectColor || "#18234a",
            blur: this.effectSize ?? 14,
            offsetX: offset ? (this.effectX ?? 5) : 0,
            offsetY: offset ? (this.effectY ?? 6) : 0,
            affectStroke: true,
          })
        : null,
    );
    this.dirty = true;
  }
  initDimensions() {
    super.initDimensions();
    if (this.initialized && this.bend) this.height += this.arcHeight();
  }
  arcHeight() {
    return (Math.abs(this.bend) * this.width) / 400;
  }
  _render(ctx) {
    const curved = this.bend && !this.isEditing;
    const fill = this.fill,
      stroke = this.stroke,
      strokeWidth = this.strokeWidth;
    try {
      if (curved) {
        const rise = this.arcHeight() * Math.sign(this.bend);
        let y = -(this.height - Math.abs(rise)) / 2;
        this._textLines.forEach((line, i) => {
          const left = -this.width / 2 + this._getLineLeftOffset(i);
          const lineHeight = this.getHeightOfLine(i);
          for (let j = 0; j < line.length; j++) {
            const box = this.__charBounds[i][j];
            const x = left + box.left + box.width / 2;
            box.renderLeft = x;
            box.renderTop =
              y +
              lineHeight / this.lineHeight / 2 +
              rise * (((2 * x) / this.width) ** 2 - 0.5);
            box.angle = Math.atan((8 * rise * x) / (this.width * this.width));
          }
          y += lineHeight;
        });
        this.path = invisiblePath;
        this.pathAlign = "center";
      }
      if (this.effect === "Neon" && !this.isEditing) {
        this.stroke = this.effectColor;
        this.strokeWidth = Math.max(1, this.fontSize * 0.06);
        this.fill = "#ffffff";
        super._render(ctx);
      }
      super._render(ctx);
    } finally {
      if (curved) this.path = undefined;
      this.fill = fill;
      this.stroke = stroke;
      this.strokeWidth = strokeWidth;
    }
  }
}
