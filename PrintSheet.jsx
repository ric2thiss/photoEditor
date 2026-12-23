import React, { useState, useMemo } from "react";
import { createPortal } from "react-dom";
import {
  Printer,
  Download,
  Minus,
  Plus,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { formats, paperSizes, arrange, tile, downloadPDF } from "./sheets";
export default function PrintSheet({ canvas, title }) {
  const [source] = useState(() => canvas.toCanvasElement());
  const [paper, setPaper] = useState("4R"),
    [edge, setEdge] = useState(false),
    [guides, setGuides] = useState(true);
  const size = paperSizes[paper],
    [width, height] = size,
    margin = edge ? 0 : 3,
    gap = edge ? 0 : 2;
  const match = formats.findIndex(
    ([, w, h]) =>
      Math.round((w * 300) / 25.4) === source.width &&
      Math.round((h * 300) / 25.4) === source.height,
  );
  const [counts, setCounts] = useState(() =>
    formats.map((_, i) =>
      i === (match < 0 ? 2 : match) ? Math.min(4, capacity(i)) : 0,
    ),
  );
  const [x, X] = useState(50),
    [y, Y] = useState(50),
    [index, setIndex] = useState(0),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const pages = arrange(size, counts, margin, gap),
    page = Math.min(index, pages.length - 1),
    total = counts.reduce((a, b) => a + b, 0);
  const tiles = useMemo(
    () => formats.map((_, i) => tile(source, i, x, y)),
    [source, x, y],
  );
  function change(i, n) {
    setIndex(0);
    setCounts(
      counts.map((v, j) =>
        i === j ? Math.min(99, Math.max(0, Math.floor(+n || 0))) : v,
      ),
    );
  }
  function capacity(i) {
    const [, w, h] = formats[i];
    return (
      Math.floor((width - 2 * margin + gap + 1e-6) / (w + gap)) *
      Math.floor((height - 2 * margin + gap + 1e-6) / (h + gap))
    );
  }
  function fill(i, n = capacity(i)) {
    setIndex(0);
    setCounts(formats.map((_, j) => (j === i ? n : 0)));
  }
  function sheet(items) {
    return (
      <svg
        aria-label="Print sheet preview"
        viewBox={"0 0 " + width + " " + height}
        width={width + "mm"}
        height={height + "mm"}
      >
        <rect width={width} height={height} fill="white" />
        {items.map(({ id, x, y, w, h }, j) => (
          <image
            key={j}
            x={x}
            y={y}
            width={w}
            height={h}
            preserveAspectRatio="none"
            href={tiles[id]}
          />
        ))}
        {guides &&
          items.map(({ x, y, w, h }, j) => (
            <rect
              key={j}
              x={x}
              y={y}
              width={w}
              height={h}
              stroke="#666"
              strokeWidth=".12"
              strokeDasharray="1 1"
              fill="none"
            />
          ))}
      </svg>
    );
  }
  async function pdf() {
    setBusy(true);
    setError("");
    try {
      await downloadPDF(pages, size, tiles, guides, title + " - " + paper);
    } catch {
      setError("PDF generation failed. Use Print to save as PDF.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="sheetLayout">
      <div className="sheetOptions">
        <label>
          Paper
          <select
            value={paper}
            onChange={(e) => {
              setPaper(e.target.value);
              setIndex(0);
            }}
          >
            <option value="4R">4R · 4 × 6 in</option>
            <option value="A4">A4 · 210 × 297 mm</option>
          </select>
        </label>
        {match >= 0 && (
          <label>
            Copies on one sheet · {formats[match][0]}
            <select
              aria-label="Copies on one sheet"
              value={
                total === counts[match] && total <= capacity(match) ? total : ""
              }
              onChange={(e) => fill(match, Number(e.target.value))}
            >
              <option disabled value="">
                Choose copies
              </option>
              {Array.from({ length: capacity(match) }, (_, i) => (
                <option key={i} value={i + 1}>
                  {i + 1} of {capacity(match)}
                </option>
              ))}
            </select>
          </label>
        )}
        <div className="quantity">
          <strong>Copies by size</strong>
          <button onClick={() => setCounts(counts.map(() => 0))}>
            Clear all
          </button>
        </div>
        {formats.map(([label], i) => (
          <div key={label} className="quantity">
            <span>{label}</span>
            <button
              aria-label={"Fewer " + label}
              disabled={!counts[i]}
              onClick={() => change(i, counts[i] - 1)}
            >
              <Minus />
            </button>
            <input
              type="number"
              aria-label={label + " copies"}
              min="0"
              max="99"
              value={counts[i]}
              onFocus={(e) => e.target.select()}
              onChange={(e) => change(i, e.target.value)}
            />
            <button
              aria-label={"More " + label}
              disabled={counts[i] >= 99}
              onClick={() => change(i, counts[i] + 1)}
            >
              <Plus />
            </button>
            <button
              title={"Fill one sheet with " + label + " only"}
              onClick={() => fill(i)}
            >
              Fill
            </button>
          </div>
        ))}
        <p>
          Mix sizes or use Fill for one sheet of a single size. Extra copies go
          on additional sheets.
        </p>
        <label>
          <input
            type="checkbox"
            checked={guides}
            onChange={(e) => setGuides(e.target.checked)}
          />
          Cutting guides
        </label>
        <label>
          <input
            type="checkbox"
            checked={edge}
            onChange={(e) => {
              setEdge(e.target.checked);
              setIndex(0);
            }}
          />
          Borderless · no gaps
        </label>
        <details>
          <summary>Adjust photo framing</summary>
          <label>
            Horizontal
            <input
              type="range"
              value={x}
              onChange={(e) => X(+e.target.value)}
            />
          </label>
          <label>
            Vertical
            <input
              type="range"
              value={y}
              onChange={(e) => Y(+e.target.value)}
            />
          </label>
          <button
            onClick={() => {
              X(50);
              Y(50);
            }}
          >
            Recenter
          </button>
        </details>
        <p>
          {edge
            ? "Use a borderless printer with expansion off."
            : "3 mm margins · 2 mm spacing."}{" "}
          Print on {paper} at 100% / Actual size. Turn off scaling, headers and
          footers.
        </p>
        {error && <p role="alert">{error}</p>}
        <div className="sheetActions">
          <button
            className="outline"
            disabled={!total}
            onClick={() => window.print()}
          >
            <Printer />
            Print
          </button>
          <button className="solid" disabled={busy || !total} onClick={pdf}>
            <Download />
            {busy ? "Preparing…" : "Download PDF"}
          </button>
        </div>
      </div>
      <div className="paperPreview">
        {total ? sheet(pages[page]) : <p>Add copies to preview the sheet.</p>}
        <div>
          <button
            disabled={page <= 0}
            aria-label="Previous sheet"
            onClick={() => setIndex(page - 1)}
          >
            <ChevronLeft />
          </button>
          {total} photos · Sheet {page + 1} of {pages.length}
          <button
            disabled={page + 1 >= pages.length}
            aria-label="Next sheet"
            onClick={() => setIndex(page + 1)}
          >
            <ChevronRight />
          </button>
        </div>
      </div>
      {total > 0 &&
        createPortal(
          <div className="printOnly">
            <style>
              {"@media print { @page {size: " +
                width +
                "mm " +
                height +
                "mm; margin: 0;} }"}
            </style>
            {pages.map((items, j) => (
              <div key={j}>{sheet(items)}</div>
            ))}
          </div>,
          document.body,
        )}
    </div>
  );
}
