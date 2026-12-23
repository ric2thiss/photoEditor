import { chromium } from "playwright";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
const browser = await chromium.launch({ channel: "chrome" });
try {
  const p = await browser.newPage();
  p.setDefaultTimeout(5000);
  const errors = [];
  p.on("pageerror", (e) => {
    console.log(e);
    errors.push(e.message);
  });
  await p.goto(process.argv[2] || "http://localhost:5173");
  const btn = (name) => p.getByRole("button", { name, exact: true });
  const click = (name) => btn(name).click();
  const key = (k) => p.keyboard.press("Control+" + k);
  const save = async () => {
    const wait = p.waitForEvent("download");
    await click("Save project");
    await click("Download .ricreates");
    return JSON.parse(await readFile(await (await wait).path()));
  };
  await p.getByRole("button", { name: /Square post/ }).click();
  const chooser = p.waitForEvent("filechooser");
  await click("Add image layer");
  await (await chooser).setFiles("public/Lakeside.jpg");
  await p.locator(".uploads img").waitFor();
  await click("Shapes");
  await click("Star");
  const board = p.locator(".upper-canvas");
  const { x, y, width: w, height: h } = await board.boundingBox();
  const drag = async (a, b, c, d) => {
    await p.mouse.move(x + w * a, y + h * b);
    await p.mouse.down();
    await p.mouse.move(x + w * c, y + h * d, { steps: 10 });
    await p.mouse.up();
  };
  await drag(0.5, 0.5, 0.72, 0.76);
  await board.click({
    position: { x: w * 0.3, y: h * 0.45 },
    modifiers: ["Shift"],
  });
  await btn("Group").waitFor();
  await click("Layers");
  assert.equal(await p.locator(".layer.active").count(), 2);
  await p.locator(".view").click({ position: { x: 5, y: 5 } });
  await drag(0.03, 0.02, 0.97, 0.98);
  await btn("Group").waitFor();
  const before = await save();
  assert.equal(before.selection.length, 2);
  await key("g");
  await btn("Ungroup").waitFor();
  await key("c");
  await btn("Paste").waitFor();
  await click("Add page");
  await key("v");
  await btn("Ungroup").waitFor();
  const doc = await save();
  assert.deepEqual(doc.pages[0].layers[0].props, doc.pages[1].layers[0].props);
  assert.equal(doc.pages[1].layers[0].children.length, 2);
  await key("Shift+g");
  await btn("Group").waitFor();
  const after = await save();
  for (const [i, l] of before.layers.entries())
    for (const prop of ["left", "top", "scaleX", "scaleY"])
      assert.ok(
        Math.abs(l.props[prop] - after.pages[1].layers[i].props[prop]) < 0.001,
        prop,
      );
  await click("Copy");
  await click("Add page");
  await click("Paste");
  await btn("Group").waitFor();
  await p.keyboard.press("Delete");
  await click("Undo");
  await btn("Group").waitFor();
  await click("Page 2");
  await click("Undo");
  await btn("Ungroup").waitFor();
  const saved = await save();
  await click("Home");
  await p.locator(".home").waitFor();
  const open = p.waitForEvent("filechooser");
  await click("Open photo or project");
  await (
    await open
  ).setFiles({
    name: "groups.ricreates",
    mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify(saved)),
  });
  await btn("Ungroup").waitFor();
  await click("Redo");
  await btn("Group").waitFor();
  await click("Layers");
  assert.equal(await p.locator(".layer.active").count(), 2);
  await click("Group");
  await click("Ungroup");
  assert.deepEqual(errors, []);
  console.log(
    "Passed Shift and drag selection, grouping, cross-page keyboard and button paste, undo and project import",
  );
} finally {
  await browser.close();
}
