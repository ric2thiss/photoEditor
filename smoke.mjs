import { chromium } from "playwright";
import { readFile } from "node:fs/promises";
import assert from "node:assert/strict";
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
    return readFile(await (await f).path());
  };
  await click("Remove BG");
  await click("Remove portrait background");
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
  await p.getByRole("slider", { name: "Brightness" }).waitFor();
  const q = p.waitForEvent("filechooser");
  await click("Open photo or project");
  await (
    await q
  ).setFiles({
    name: "test.mikasa",
    mimeType: "application/json",
    buffer: file,
  });
  await p.getByText("413 × 531 px").waitFor();
  await click("Layers");
  await p.getByText("Circle", { exact: true }).waitFor();
  await click("Export");
  assert.deepEqual((await download("Download PNG")).equals(png), true);
  assert.equal(doc.mikasa, 1);
  const legacy = p.waitForEvent("filechooser");
  await click("Open photo or project");
  delete doc.mikasa;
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
  await p.getByText("826 × 1062 px").waitFor();
  await p.keyboard.press("u");
  await click("Star");
  assert.equal(
    JSON.parse(await download("Save project")).layers.at(-1).props.label,
    "Star",
  );
  assert.deepEqual(errors, []);
  console.log(
    "Passed local inference, undo, filter, layers, resize, paste and pixel-identical project round trip.",
  );
} finally {
  await browser.close();
}

