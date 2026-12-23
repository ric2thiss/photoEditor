import { chromium } from "playwright";
import { readFile } from "node:fs/promises";
import assert from "node:assert/strict";
import { PDFDocument } from "pdf-lib";
import { inflateSync } from "node:zlib";
const browser = await chromium.launch({ channel: "chrome" });
try {
  const p = await browser.newPage();
  const url = process.argv[2] || "http://localhost:5173";
  const errors = [];
  p.setDefaultTimeout(8000);
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("request", (r) => {
    if (!r.url().startsWith(url) && /^https?:/.test(r.url()))
      errors.push("External request " + r.url());
  });
  await p.goto(url);
  const button = (name) => p.getByRole("button", { name, exact: true });
  const click = (name) => button(name).click();
  const download = async (name) => {
    const f = p.waitForEvent("download");
    await click(name);
    if (name === "Save project") await click("Download .ricreates");
    return readFile(await (await f).path());
  };
  await p.setViewportSize({ width: 1280, height: 690 });
  const bar = () =>
    p
      .locator("nav")
      .evaluate((n) => [
        n.scrollWidth - n.clientWidth,
        getComputedStyle(n).scrollbarWidth,
        getComputedStyle(n).scrollbarColor,
      ]);
  const photo = p.waitForEvent("filechooser");
  await click("Edit a photo");
  await (await photo).setFiles("public/Lakeside.jpg");
  await p.getByRole("slider", { name: "Brightness" }).waitFor();
  const dark = await bar();
  assert.deepEqual(dark.slice(0, 2), [0, "thin"]);
  await click("Theme");
  await click("Light");
  assert.notEqual((await bar())[2], dark[2]);
  await click("Dark");
  await click("Close");
  const mask = p.getByLabel("Refine mask");
  const pixel = () =>
    mask.evaluate((c) =>
      Array.from(
        c.getContext("2d").getImageData(c.width / 2, c.height / 2, 1, 1).data,
      ),
    );
  await click("Remove BG");
  await click("Erase & restore");
  const original = await pixel();
  await mask.click();
  assert.equal((await pixel())[3], 0);
  await p.getByTitle("Undo stroke").click();
  assert.deepEqual(await pixel(), original);
  await p.getByTitle("Redo stroke").click();
  await click("Blue");
  await click("Apply changes");
  await p.locator(".shade").waitFor({ state: "hidden" });
  async function exportedCenter() {
    await click("Export");
    const png = await download("Download PNG");
    return p.evaluate(async (data) => {
      const im = new Image();
      im.src = "data:image/png;base64," + data;
      await im.decode();
      const ctx = document.createElement("canvas").getContext("2d");
      ctx.drawImage(im, -im.width / 2, -im.height / 2);
      return Array.from(ctx.getImageData(0, 0, 1, 1).data);
    }, png.toString("base64"));
  }
  assert.deepEqual(await exportedCenter(), [0, 102, 204, 255]);
  const sample = await p.evaluate(() => {
    const c = document.createElement("canvas"),
      ctx = c.getContext("2d");
    ctx.fillStyle = "#129944";
    ctx.fillRect(0, 0, c.width, c.height);
    return c.toDataURL().split(",")[1];
  });
  await p.locator("aside input[type=file]").setInputFiles({
    name: "green.png",
    mimeType: "image/png",
    buffer: Buffer.from(sample, "base64"),
  });
  await p.getByText("Photo background", { exact: true }).waitFor();
  assert.deepEqual(await exportedCenter(), [18, 153, 68, 255]);
  const cutout = await download("Save project");
  assert.ok(JSON.parse(cutout).layers[1].original);
  assert.ok(JSON.parse(cutout).layers[0].backdrop);
  await p.reload();
  const openMask = p.waitForEvent("filechooser");
  await click("Open photo or project");
  await (
    await openMask
  ).setFiles({
    name: "cutout.mikasa",
    mimeType: "application/json",
    buffer: Buffer.from(
      JSON.stringify({
        ...JSON.parse(cutout),
        ricreates: undefined,
        mikasa: 1,
      }),
    ),
  });
  await p.locator(".home").waitFor({ state: "hidden" });
  assert.deepEqual(await exportedCenter(), [18, 153, 68, 255]);
  await click("Layers");
  await click("White");
  assert.deepEqual(await exportedCenter(), [255, 255, 255, 255]);
  await click("Red");
  assert.deepEqual(await exportedCenter(), [220, 32, 39, 255]);
  await click("Transparent");
  await click("Remove BG");
  await click("Erase & restore");
  assert.equal((await pixel())[3], 0);
  await click("Restore");
  await mask.click();
  assert.deepEqual(await pixel(), original);
  await click("Apply changes");
  await click("Remove BG");
  await click("Remove portrait background");
  await click("Done");
  await p.getByText("Canvas background").waitFor();
  await click("Undo");
  await p.locator(".shade").waitFor({ state: "hidden" });
  await click("Filters");
  await click("Golden");
  await click("Shapes");
  await click("Circle");
  await click("Resize");
  await p.locator("select").first().selectOption({ index: 3 });
  await click("Apply size");
  await p.evaluate(async () => {
    const blob = await new Promise((resolve) =>
      document.querySelector(".lower-canvas").toBlob(resolve),
    );
    const t = new DataTransfer();
    t.items.add(new File([blob], "paste.png", { type: "image/png" }));
    document.body.dispatchEvent(
      new ClipboardEvent("paste", { bubbles: true, clipboardData: t }),
    );
  });
  await p.getByText("paste", { exact: true }).waitFor();
  const file = await download("Save project");
  const doc = JSON.parse(file);
  assert.equal(doc.layers.length, 3);
  assert.equal(doc.layers[0].grade.Temperature, 42);
  await click("Export");
  const png = await download("Download PNG");
  assert.equal(png.readUInt32BE(16), 413);
  assert.equal(png.readUInt32BE(20), 531);
  await p.reload();
  const q = p.waitForEvent("filechooser");
  await click("Open photo or project");
  await (
    await q
  ).setFiles({
    name: "test.ricreates",
    mimeType: "application/json",
    buffer: file,
  });
  await p.getByText("413 × 531 px").waitFor();
  await click("Layers");
  await p.getByText("Circle", { exact: true }).waitFor();
  await click("Export");
  assert.deepEqual((await download("Download PNG")).equals(png), true);
  assert.equal(doc.ricreates, 1);
  const legacy = p.waitForEvent("filechooser");
  await click("Open photo or project");
  delete doc.ricreates;
  await (
    await legacy
  ).setFiles({
    name: "legacy.forma",
    mimeType: "application/json",
    buffer: Buffer.from(
      JSON.stringify({ ...doc, forma: 1, title: "Legacy test" }),
    ),
  });
  await p.getByText("Legacy test").waitFor();
  await p.keyboard.press("1");
  await p.mouse.move(450, 320);
  await p.keyboard.down("Control");
  await p.mouse.wheel(0, -120);
  await p.keyboard.up("Control");
  await p.waitForFunction(
    () => document.querySelector(".board").offsetWidth > 420,
  );
  await p.keyboard.press("l");
  const box = await p.locator(".outlineTool").boundingBox();
  await p.mouse.move(box.x + 100, box.y + 120);
  await p.mouse.down();
  for (const [x, y] of [
    [230, 120],
    [230, 240],
    [100, 240],
    [100, 120],
  ])
    await p.mouse.move(box.x + x, box.y + y, { steps: 4 });
  await p.mouse.up();
  await click("Copy selection");
  await p.getByText("Selection", { exact: true }).waitFor();
  await p.keyboard.press("e");
  await click("Enhance resolution");
  await p.getByText("826 × 1062 px", { exact: true }).waitFor();
  await p.keyboard.press("u");
  await click("Star");
  assert.equal(
    JSON.parse(await download("Save project")).layers.at(-1).props.label,
    "Star",
  );
  await p.keyboard.press("p");
  await click("Clear all");
  await p.getByLabel("Borderless").check();
  await p.getByTitle("Fill one sheet with 2 × 2 in only").click();
  const pdf = async () => PDFDocument.load(await download("Download PDF"));
  const content = (doc) =>
    inflateSync(doc.getPage(0).node.Contents().lookup(0).contents).toString();
  const sheet = await pdf();
  assert.equal(sheet.getPageCount(), 1);
  assert.equal(sheet.getPage(0).getWidth(), 288);
  assert.equal(Math.round(sheet.getPage(0).getHeight()), 432);
  assert.equal(content(sheet).match(/144 0 0 144 0 0 cm/g).length, 6);
  assert.equal(content(sheet).match(/\] 0 d/g).length, 6);
  await p.getByLabel("Cutting guides").uncheck();
  await click("More 2 × 2 in");
  const multi = await pdf();
  assert.equal(multi.getPageCount(), 2);
  assert.ok(!content(multi).includes("] 0 d"));
  assert.equal(
    (
      await PDFDocument.load(await p.pdf({ preferCSSPageSize: true }))
    ).getPageCount(),
    2,
  );
  await p.locator("article select").selectOption("A4");
  await click("More Passport · 35 × 45 mm");
  const mixed = await pdf();
  assert.equal(mixed.getPageCount(), 1);
  assert.equal(content(mixed).match(/ Do/g).length, 8);
  assert.ok(Math.abs((mixed.getPage(0).getHeight() * 25.4) / 72 - 297) < 0.001);
  assert.deepEqual(errors, []);
  console.log(
    "Passed mask erase and restore across project reload, scrollbar checks, local inference, undo, filter, layers, resize, paste and pixel-identical project round trip.",
  );
} finally {
  await browser.close();
}
