import React, { useState } from "react";
import {
  Bold,
  Italic,
  Underline,
  Strikethrough,
  AlignLeft,
  AlignCenter,
  AlignRight,
  AlignJustify,
  ChevronDown,
  Plus,
  Check,
  CaseUpper,
  CaseLower,
} from "lucide-react";
import "@fontsource/pacifico/latin-400.css";
import "@fontsource/dancing-script/latin-400.css";
import "@fontsource/great-vibes/latin-400.css";
import "@fontsource/caveat/latin-400.css";
import "@fontsource/playfair-display/latin-400.css";
import "@fontsource/montserrat/latin-400.css";
import "@fontsource/bebas-neue/latin-400.css";
import "@fontsource/fredoka/latin-400.css";
import "@fontsource/lora/latin-400.css";
import "@fontsource/press-start-2p/latin-400.css";

const families = {
  Cursive: ["Dancing Script", "Great Vibes", "Pacifico", "Caveat"],
  Sans: ["Montserrat", "Fredoka", "Arial", "Verdana", "Trebuchet MS"],
  Serif: ["Playfair Display", "Lora", "Georgia", "Times New Roman"],
  Display: ["Bebas Neue", "Press Start 2P", "Impact", "Courier New"],
};
const fonts = Object.values(families).flat();
export function loadFont(name) {
  if (fonts.includes(name)) return document.fonts.load('32px "' + name + '"');
}
const presets = [
  ["Heading", "Montserrat", 0.095, "bold"],
  ["Subheading", "Lora", 0.06, "normal"],
  ["Body text", "Arial", 0.037, "normal"],
  ["Signature", "Dancing Script", 0.095, "normal"],
];
const formatButtons = [
  ["Bold", Bold, "fontWeight", "bold", "normal"],
  ["Italic", Italic, "fontStyle", "italic", "normal"],
  ["Underline", Underline, "underline", true, false],
  ["Strikethrough", Strikethrough, "linethrough", true, false],
];
export function textToggle(o, label) {
  const [, , prop, on, off] = formatButtons.find(([name]) => name === label);
  return { [prop]: o[prop] === on ? off : on };
}

function FontPicker({ value, choose }) {
  const [open, setOpen] = useState(false),
    [query, search] = useState("");
  const match = fonts.filter(
    (font) =>
      font.toLowerCase().includes(query.trim().toLowerCase()) ||
      Object.entries(families).some(
        ([category, list]) =>
          category.toLowerCase().includes(query.trim().toLowerCase()) &&
          list.includes(font),
      ),
  );
  return (
    <>
      <button
        className="fontCurrent"
        aria-label="Font family"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        <span style={{ fontFamily: value }}>{value}</span>
        <ChevronDown />
      </button>
      {open && (
        <div className="fontMenu">
          <input
            type="search"
            autoFocus
            aria-label="Search fonts"
            placeholder="Search fonts or try cursive"
            value={query}
            onChange={(e) => search(e.target.value)}
          />
          <div className="fontList">
            {Object.entries(families).map(([category, list]) => {
              const names = list.filter((name) => match.includes(name));
              return names.length ? (
                <React.Fragment key={category}>
                  <small>{category}</small>
                  {names.map((name) => (
                    <button
                      key={name}
                      style={{ fontFamily: name }}
                      aria-pressed={value === name}
                      onClick={() => {
                        choose(name);
                        setOpen(false);
                        search("");
                      }}
                    >
                      {name}
                      {value === name && <Check />}
                    </button>
                  ))}
                </React.Fragment>
              ) : null;
            })}
            {!match.length && <p>No matching fonts.</p>}
          </div>
        </div>
      )}
    </>
  );
}

function Numeric({ label, value, min, max, step = 1, set }) {
  return (
    <label>
      {label}
      <input
        aria-label={label}
        type="number"
        key={value}
        min={min}
        max={max}
        step={step}
        defaultValue={value}
        onKeyDown={(e) => {
          if (e.key === "Enter") e.currentTarget.blur();
        }}
        onBlur={(e) => {
          const n = e.currentTarget.valueAsNumber;
          if (!Number.isFinite(n) || n < min || n > max)
            e.currentTarget.value = value;
          else if (n !== value) set(n);
        }}
      />
    </label>
  );
}
export function TextTools({
  text,
  create,
  change,
  color,
  setColor,
  maxSize,
  finish,
}) {
  const o = text;
  return (
    <div className="textTools">
      <button
        className="solid wide"
        onClick={() => create("Your text", "Arial", 0.1, "normal")}
      >
        <Plus />
        Add text
      </button>
      {!o && (
        <>
          <h3>Text styles</h3>
          <div className="textPresets">
            {presets.map(([name, font, scale, weight]) => (
              <button
                key={name}
                style={{ fontFamily: font, fontWeight: weight }}
                onClick={() => create(name, font, scale, weight)}
              >
                {name}
                <Plus />
              </button>
            ))}
          </div>
          <p>
            Choose a style to add a text box, or select existing text to format
            it.
          </p>
        </>
      )}
      {o && (
        <>
          <FontPicker
            value={o.fontFamily}
            choose={async (font) => {
              await loadFont(font);
              change({ fontFamily: font });
            }}
          />
          <div className="textFields">
            <Numeric
              label="Font size"
              value={+o.fontSize.toFixed(2)}
              min={1}
              max={10000}
              step={0.5}
              set={(fontSize) => change({ fontSize })}
            />
            <label>
              Text color
              <input
                aria-label="Text color"
                type="color"
                value={o.fill || color}
                onChange={(e) => {
                  setColor(e.target.value);
                  change({ fill: e.target.value });
                }}
              />
            </label>
          </div>
          <input
            type="range"
            aria-label="Adjust font size"
            min={1}
            max={maxSize}
            value={o.fontSize}
            style={{
              "--zero": "0%",
              "--pos":
                Math.min(100, (100 * (o.fontSize - 1)) / (maxSize - 1)) + "%",
            }}
            onChange={(e) => change({ fontSize: +e.target.value }, true)}
            onKeyUp={finish}
            onPointerUp={finish}
          />
          <div className="formatRow">
            {formatButtons.map(([name, Icon, prop, on]) => (
              <button
                key={name}
                aria-label={name}
                aria-pressed={o[prop] === on}
                onClick={() => change(textToggle(o, name))}
              >
                <Icon />
              </button>
            ))}
            {[
              [CaseUpper, "Uppercase"],
              [CaseLower, "Lowercase"],
            ].map(([Icon, label]) => (
              <button
                key={label}
                aria-label={label}
                onClick={() =>
                  change({
                    text:
                      label === "Uppercase"
                        ? o.text.toUpperCase()
                        : o.text.toLowerCase(),
                  })
                }
              >
                <Icon />
              </button>
            ))}
          </div>
          <div className="formatRow">
            {[
              [AlignLeft, "left"],
              [AlignCenter, "center"],
              [AlignRight, "right"],
              [AlignJustify, "justify"],
            ].map(([Icon, align]) => (
              <button
                key={align}
                aria-label={"Align text " + align}
                aria-pressed={o.textAlign === align}
                onClick={() => change({ textAlign: align })}
              >
                <Icon />
              </button>
            ))}
          </div>
          <div className="textFields">
            <Numeric
              label="Letter spacing"
              min={-200}
              max={2000}
              step={10}
              value={o.charSpacing}
              set={(charSpacing) => change({ charSpacing })}
            />
            <Numeric
              label="Line height"
              min={0.5}
              max={5}
              step={0.05}
              value={o.lineHeight}
              set={(lineHeight) => change({ lineHeight })}
            />
          </div>
          <h3>Text effects</h3>
          <div className="textFields">
            <Numeric
              label="Outline width"
              value={o.stroke ? o.strokeWidth : 0}
              min={0}
              max={100}
              set={(strokeWidth) =>
                change({
                  strokeWidth,
                  stroke: o.stroke || "#121932",
                  paintFirst: "stroke",
                })
              }
            />
            <label>
              Outline color
              <input
                type="color"
                aria-label="Outline color"
                value={o.stroke || "#121932"}
                onChange={(e) =>
                  change({
                    stroke: e.target.value,
                    strokeWidth: o.strokeWidth || 1,
                    paintFirst: "stroke",
                  })
                }
              />
            </label>
          </div>
          <div className="highlighter">
            <button
              className="outline"
              aria-pressed={!!o.textBackgroundColor}
              onClick={() =>
                change({
                  textBackgroundColor: o.textBackgroundColor ? "" : "#ffeb87",
                })
              }
            >
              Highlight
            </button>
            <input
              aria-label="Highlight color"
              type="color"
              value={o.textBackgroundColor || "#ffeb87"}
              onChange={(e) => change({ textBackgroundColor: e.target.value })}
            />
          </div>
          <p>
            Double-click the text to edit it. Formatting applies to the whole
            box.
          </p>
        </>
      )}
    </div>
  );
}
