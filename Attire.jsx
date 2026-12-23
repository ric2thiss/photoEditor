import React from "react";
import { ImagePlus, Printer } from "lucide-react";
const outfits = [
  { label: "Black tuxedo", url: "/tuxedo.png", collar: 0.04 },
  { label: "Ivory blazer", url: "/ivory.png", collar: 0.1 },
  { label: "Navy suit", url: "/navy-suit.png", collar: 0.21 },
  { label: "Charcoal blazer", url: "/charcoal-blazer.png", collar: 0.31 },
];
export const collar = (item) =>
  (outfits.find((o) => o.label === item.attire) || outfits[0]).collar;
export function fitAttire(item, w, h) {
  const { collar } = outfits.find((o) => o.label === item.attire) || outfits[0];
  const scale = Math.max(
    (w * 1.1) / item.width,
    (h * 0.47) / ((1 - collar) * item.height),
  );
  item.set({
    scaleX: scale,
    scaleY: scale,
    angle: 0,
    left: w / 2,
    top: h * 0.54 + (0.5 - collar) * item.height * scale,
  });
  item.setCoords();
}
export function Attire({
  selected,
  removeBackground,
  color,
  setColor,
  choose,
  upload,
  resize,
  sizes,
  print,
  fit,
  adjust,
  commit,
  Slider,
  w,
  h,
}) {
  return (
    <>
      <button className="wide outline" onClick={upload}>
        <ImagePlus />
        Open portrait
      </button>
      <p>
        Choose a size to crop and center your face. Use a front-facing photo and
        check the framing before printing.
      </p>
      <label>ID photo size</label>
      <select
        aria-label="ID photo size"
        value=""
        onChange={(e) => resize(...sizes[e.target.value])}
      >
        <option value="" disabled>
          {w} × {h} px
        </option>
        {Object.keys(sizes)
          .slice(0, 5)
          .map((k) => (
            <option key={k} value={k}>
              {k}
            </option>
          ))}
      </select>
      <button
        className="wide outline"
        disabled={!removeBackground}
        onClick={() => resize(w, h)}
        title="Center the eyes and crop to the current canvas"
      >
        Auto-crop face
      </button>
      <label>
        ID background color{" "}
        <input
          aria-label="ID background color"
          type="color"
          value={color}
          onChange={(e) => setColor(e.target.value)}
        />
      </label>
      <div className="idColors">
        {Object.entries({
          White: "#ffffff",
          Blue: "#2472ce",
          Red: "#ce2839",
          Gray: "#dedede",
        }).map(([name, value]) => (
          <button
            key={name}
            title={name}
            aria-label={name + " ID background"}
            aria-pressed={value === color}
            style={{ background: value }}
            onClick={() => setColor(value)}
          />
        ))}
      </div>
      <button
        className="wide outline"
        disabled={!removeBackground}
        onClick={removeBackground}
        title="Automatically isolate the portrait and apply the selected color"
      >
        {color === "#ffffff" ? "Remove ID background" : "Apply ID background"}
      </button>
      <div className="outfits">
        {outfits.map((option) => (
          <button
            key={option.label}
            onClick={() => choose(option)}
            aria-pressed={selected?.attire === option.label}
          >
            <img src={option.url} alt="" />
            {option.label}
          </button>
        ))}
      </div>
      {selected?.attire && (
        <>
          <p>
            Drag and resize on the canvas. Selecting another outfit replaces
            this layer.
          </p>
          <Slider
            name="Outfit width (%)"
            min={20}
            max={250}
            value={Math.round((selected.width * selected.scaleX * 100) / w)}
            onChange={(v) => {
              const scale = (w * v) / 100 / selected.width;
              adjust({ scaleX: scale, scaleY: scale });
            }}
            onEnd={commit}
          />
          <Slider
            name="Vertical position (%)"
            min={0}
            max={150}
            value={Math.round((selected.top * 100) / h)}
            onChange={(v) => adjust({ top: (h * v) / 100 })}
            onEnd={commit}
          />
          <button className="outline wide" onClick={fit}>
            Auto-fit outfit
          </button>
        </>
      )}
      <button className="solid wide" onClick={print}>
        <Printer />
        Print ID sheet
      </button>
      <p>
        Check the recipient’s photo rules before using edited clothing for an
        official ID.
      </p>
    </>
  );
}
