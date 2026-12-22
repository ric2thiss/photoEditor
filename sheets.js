import { surface } from "./image";
export const formats = [
  ["1 × 1 in", 25.4, 25.4],
  ["2 × 2 in", 50.8, 50.8],
  ["Passport · 35 × 45 mm", 35, 45],
  ["US visa · 2 × 2 in", 50.8, 50.8],
  ["Visa · 33 × 48 mm", 33, 48],
];
export const paperSizes = { "4R": [101.6, 152.4], A4: [210, 297] };
// All layout coordinates are in millimetres. Pack tallest rows first.
export function arrange([width, height], counts, margin, gap) {
  const rows = [];
  for (const id of [1, 3, 4, 2, 0]) {
    const [, w, h] = formats[id];
    for (let n = 0; n < counts[id]; n++) {
      let row = rows.find(
        (r) => r.width + gap + w <= width - 2 * margin + 1e-6,
      );
      if (!row) {
        row = { height: h, width: 0, items: [] };
        rows.push(row);
      }
      const x = row.width ? row.width + gap : 0;
      row.items.push({ id, x, w, h });
      row.width = x + w;
    }
  }
  const pages = [];
  for (const row of rows) {
    let page = pages.at(-1);
    if (!page || page.height + gap + row.height > height - 2 * margin + 1e-6) {
      page = { height: 0, items: [] };
      pages.push(page);
    }
    const y = page.height ? page.height + gap : 0;
    for (const item of row.items)
      page.items.push({ ...item, x: item.x + (width - row.width) / 2, y });
    page.height = y + row.height;
  }
  return pages.map((p) =>
    p.items.map((item) => ({ ...item, y: item.y + (height - p.height) / 2 })),
  );
}
export function tile(image, id, x, y) {
  const [, w, h] = formats[id],
    width = Math.round((w * 300) / 25.4),
    height = Math.round((h * 300) / 25.4);
  const ctx = surface(width, height),
    scale = Math.max(width / image.width, height / image.height);
  ctx.fillStyle = "white";
  ctx.fillRect(0, 0, width, height);
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(
    image,
    ((width - image.width * scale) * x) / 100,
    ((height - image.height * scale) * y) / 100,
    image.width * scale,
    image.height * scale,
  );
  return ctx.canvas.toDataURL();
}
export async function downloadPDF(pages, [width, height], tiles, guides, name) {
  const { PDFDocument, rgb } = await import("pdf-lib");
  const pdf = await PDFDocument.create(),
    unit = 72 / 25.4,
    images = {};
  for (const items of pages) {
    const page = pdf.addPage([width * unit, height * unit]);
    for (const { id, x, y, w, h } of items) {
      images[id] ??= await pdf.embedPng(tiles[id]);
      const box = {
        x: x * unit,
        y: (height - y - h) * unit,
        width: w * unit,
        height: h * unit,
      };
      page.drawImage(images[id], box);
      if (guides)
        page.drawRectangle({
          ...box,
          borderWidth: 0.12 * unit,
          borderColor: rgb(0.4, 0.4, 0.4),
          borderDashArray: [unit, unit],
        });
    }
  }
  const url = URL.createObjectURL(
    new Blob([await pdf.save()], { type: "application/pdf" }),
  );
  const link = document.createElement("a");
  link.href = url;
  link.download = name + ".pdf";
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}
