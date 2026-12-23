import React, { useState } from "react";
import { Download } from "lucide-react";

export function PagePicker({ pages, active, format, output }) {
  const [selected, set] = useState([active]);
  const all = pages.map((_, i) => i);
  const zip = format !== "PDF" && selected.length > 1;
  return (
    <>
      {pages.length > 1 && (
        <>
          <div className="pageChoices">
            <button
              className={
                selected.length === 1 && selected[0] === active ? "active" : ""
              }
              onClick={() => set([active])}
            >
              Current page
            </button>
            <button
              className={selected.length === pages.length ? "active" : ""}
              onClick={() => set(all)}
            >
              All pages
            </button>
            <button onClick={() => set([])}>Clear</button>
          </div>
          <div className="pageChecks">
            {pages.map((page, i) => (
              <label key={i}>
                <input
                  type="checkbox"
                  aria-label={"Page " + (i + 1)}
                  checked={selected.includes(i)}
                  onChange={(e) =>
                    set(
                      e.target.checked
                        ? [...selected, i]
                        : selected.filter((n) => n !== i),
                    )
                  }
                />
                Page {i + 1}
                {i === active ? " (current)" : ""}
                <span>
                  {page.W} × {page.H}
                </span>
              </label>
            ))}
          </div>
        </>
      )}
      <p aria-live="polite">
        {!selected.length
          ? "Select at least one page."
          : selected.length +
            " of " +
            pages.length +
            " selected · " +
            (format === "PDF"
              ? "One PDF document"
              : zip
                ? "One ZIP with numbered images"
                : "Single image")}
      </p>
      <button
        className="solid"
        disabled={!selected.length}
        onClick={() => output(all.filter((i) => selected.includes(i)))}
      >
        <Download />
        Download {zip ? "ZIP" : format}
      </button>
    </>
  );
}

async function encode(el, type, quality) {
  const blob = await new Promise((resolve) =>
    el.toBlob(resolve, type, quality / 100),
  );
  if (!blob || blob.type !== type)
    throw Error("Unable to encode this format in your browser.");
  return new Uint8Array(await blob.arrayBuffer());
}

export async function exportPages(indices, format, quality, render) {
  const pdf =
    format === "PDF"
      ? await (await import("pdf-lib")).PDFDocument.create()
      : null;
  const ext = pdf ? "png" : format.toLowerCase();
  const type = "image/" + ext;
  const files = {};
  for (const i of indices) {
    const el = await render(i);
    const { width, height } = el;
    if (format === "JPEG") {
      const ctx = el.getContext("2d");
      ctx.globalCompositeOperation = "destination-over";
      ctx.fillStyle = "white";
      ctx.fillRect(0, 0, width, height);
    }
    const bytes = await encode(el, type, quality);
    el.width = el.height = 0;
    if (pdf) {
      const image = await pdf.embedPng(bytes);
      const page = pdf.addPage([(width * 72) / 300, (height * 72) / 300]);
      page.drawImage(image, { ...page.getSize() });
      await image.embed();
    } else if (indices.length === 1) return [new Blob([bytes], { type }), ext];
    else files["Page-" + String(i + 1).padStart(3, "0") + "." + ext] = bytes;
  }
  if (pdf)
    return [new Blob([await pdf.save()], { type: "application/pdf" }), "pdf"];
  const { zipSync } = await import("fflate");
  return [
    new Blob([zipSync(files, { level: 0 })], { type: "application/zip" }),
    "zip",
  ];
}
