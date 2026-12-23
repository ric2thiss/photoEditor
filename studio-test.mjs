import { PDFDocument } from "pdf-lib";
import { unzipSync } from "fflate";
import { chromium } from "playwright";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
const browser = await chromium.launch({ channel: "chrome" });
try {
  const p = await browser.newPage();
  p.setDefaultTimeout(15000);
  p.on("console", (m) => {
    if (m.type() === "error") console.log(m.text());
  });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  await p.goto(process.argv[2] || "http://localhost:5173");
  const click = (name) => p.getByRole("button", { name, exact: true }).click();
  await p.getByRole("button", { name: /Square post/ }).click();
  const chooser = p.waitForEvent("filechooser");
  await click("Add image layer");
  await (await chooser).setFiles("public/Lakeside.jpg");
  await p.locator(".uploads img").waitFor();
  const board = await p.locator(".upper-canvas").boundingBox();
  const ratio = await p
    .locator(".uploads img")
    .evaluate((img) => img.naturalHeight / img.naturalWidth);
  const right = board.x + board.width * 0.875,
    bottom = board.y + board.height * (0.5 + 0.375 * ratio);
  await p.mouse.move(right, bottom);
  await p.mouse.down();
  await p.mouse.move(right - 45, bottom - 45 * ratio, { steps: 8 });
  await p.mouse.up();
  await click("Crop");
  await click("Crop photo");
  const corner = await p.locator(".photoCrop b").first().boundingBox();
  await p.mouse.move(corner.x + 10, corner.y + 10);
  await p.mouse.down();
  await p.mouse.move(corner.x + 100, corner.y + 80, { steps: 8 });
  await p.mouse.up();
  await click("Apply crop");
  await click("Layers");
  await click("Duplicate");
  const rows = p.locator(".layer");
  await rows.first().dragTo(rows.nth(1));
  await click("Duplicate page");
  await click("Page 2");
  await click("Add page");
  await p.locator(".uploads img").click();

  const downloadBytes = async (name) => {
    const event = p.waitForEvent("download");
    await click(name);
    return readFile(await (await event).path());
  };
  await click("Undo");
  await click("Page 1");
  await click("Undo");
  await click("Page 3");
  await click("Redo");
  await click("Page 1");
  await click("Export");
  await click("Clear");
  assert.ok(await p.getByRole("button", { name: "Download PNG" }).isDisabled());
  for (const n of [3, 1])
    await p.getByRole("checkbox", { name: "Page " + n }).check();
  const files = unzipSync(await downloadBytes("Download ZIP"));
  assert.deepEqual(Object.keys(files), ["Page-001.png", "Page-003.png"]);
  assert.equal(Buffer.from(files["Page-003.png"]).readUInt32BE(16), 1080);
  await click("Export");
  await p.getByLabel("Export format").selectOption("PDF");
  await click("All pages");
  const pdf = await PDFDocument.load(await downloadBytes("Download PDF"));
  assert.equal(pdf.getPageCount(), 3);
  assert.equal(pdf.getPage(0).getWidth(), 259.2);
  await click("Redo");
  await click("Home");
  await p.locator(".recents img").waitFor();
  await p.reload();
  await p.locator(".recents img").click();
  await click("Page 1");
  const download = p.waitForEvent("download");
  await click("Save project");
  await click("Download .ricreates");
  const file = await download;
  assert.match(file.suggestedFilename(), /\.ricreates$/);
  const doc = JSON.parse(await readFile(await file.path()));
  assert.deepEqual(
    doc.pages.map((x) => x.layers.length),
    [2, 2, 1],
  );
  assert.ok(doc.pages[0].layers[0].props.cropX > 0);
  assert.ok(
    doc.pages[0].layers[0].props.left > doc.pages[0].layers[1].props.left,
  );
  assert.ok(
    doc.pages[0].layers[0].props.scaleX < doc.pages[2].layers[0].props.scaleX,
  );
  assert.equal(doc.uploads.length, 1);
  assert.deepEqual(errors, []);
  console.log(
    "Passed crop, layer drag, multiple pages, reused uploads, page histories, ZIP, PDF and local reload",
  );
} finally {
  await browser.close();
}
