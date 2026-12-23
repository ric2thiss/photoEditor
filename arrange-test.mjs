import { chromium } from "playwright";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
const browser = await chromium.launch({ channel: "chrome" });
try {
  const p = await browser.newPage();
  p.setDefaultTimeout(6500);
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  await p.goto(process.argv[2] || "http://localhost:5173");
  const click = (name) => p.getByRole("button", { name, exact: true }).click();
  const layers = [
    [130, 100, 100, 80],
    [360, 270, 160, 120],
    [850, 810, 140, 100],
  ].map(([left, top, width, height]) => ({
    type: "rect",
    props: {
      left,
      top,
      width,
      height,
      strokeWidth: 0,
      fill: "#4444ff",
      label: "Box",
    },
  }));
  const file = p.waitForEvent("filechooser");
  await click("Open photo or project");
  await (
    await file
  ).setFiles({
    name: "align.ricreates",
    mimeType: "application/json",
    buffer: Buffer.from(
      JSON.stringify({
        ricreates: 1,
        W: 1000,
        H: 1000,
        title: "Align",
        layers,
      }),
    ),
  });
  const board = p.locator(".upper-canvas");
  await p.locator(".home").waitFor({ state: "hidden" });
  const save = async () => {
    const wait = p.waitForEvent("download");
    await click("Save project");
    await click("Download .ricreates");
    return JSON.parse(await readFile(await (await wait).path())).layers.map(
      (l) => l.props,
    );
  };
  const close = (a, b) => assert.ok(Math.abs(a - b) < 0.01, a + " != " + b);
  await p.locator(".shade").waitFor({ state: "hidden" });
  await p.keyboard.press("Control+a");
  await click("Space evenly horizontally");
  await click("Space evenly vertically");
  let [a, b, c] = await save();
  close(a.left, 130);
  close(c.top, 810);
  close(
    b.left - a.left - (a.width + b.width) / 2,
    c.left - b.left - (b.width + c.width) / 2,
  );
  close(
    b.top - a.top - (a.height + b.height) / 2,
    c.top - b.top - (b.height + c.height) / 2,
  );
  await click("Undo");
  close((await save())[1].top, 270);
  await click("Redo");
  for (const [action, pos, size, k] of [
    ["left", "left", "width", -0.5],
    ["right", "left", "width", 0.5],
    ["horizontal centers", "left", "width", 0],
    ["top", "top", "height", -0.5],
    ["bottom", "top", "height", 0.5],
    ["vertical centers", "top", "height", 0],
  ]) {
    await click("Align " + action);
    const items = await save();
    for (const item of items)
      close(item[pos] + item[size] * k, items[0][pos] + items[0][size] * k);
    await click("Undo");
  }
  await p.locator(".view").click({ position: { x: 5, y: 5 } });
  const guides = p.locator(".snapGuides span:visible");
  async function drag(tx, ty, expected, bypass = false) {
    await p.locator(".view").click({ position: { x: 5, y: 5 } });
    const { x, y, width: w } = await board.boundingBox();
    const move = (a, b, d = 0) =>
      p.mouse.move(x + (w * a) / 1000 + d, y + (w * b) / 1000 + d);
    await move(130, 100);
    if (bypass) await p.keyboard.down("Alt");
    await p.mouse.down();
    await move(tx, ty, 3);
    assert.equal(await guides.count(), expected);
    await p.mouse.up();
    if (bypass) await p.keyboard.up("Alt");
    assert.equal(await guides.count(), 0);
    const [item] = await save();
    if (!bypass) {
      close(item.left, tx);
      if (expected === 2) close(item.top, ty);
    } else assert.ok(item.left > tx + 1);
    await click("Undo");
  }
  await drag(500, 500, 2);
  await drag(830, 320, 1);
  await click("Zoom in");
  await drag(500, 500, 2);
  await drag(500, 500, 0, true);
  assert.deepEqual(errors, []);
  console.log(
    "Passed six alignments, equal gaps, undo, center and edge snapping, zoom and Alt override",
  );
} finally {
  await browser.close();
}
