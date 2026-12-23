import { chromium } from "playwright";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
const browser = await chromium.launch({ channel: "chrome" });
try {
  const p = await browser.newPage();
  p.setDefaultTimeout(7000);
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  await p.goto(process.argv[2] || "http://localhost:5173");
  const button = (name) => p.getByRole("button", { name, exact: true });
  const click = async (name) => {
    await button(name).click();
    await p
      .locator(".shade")
      .filter({ hasText: "Processing on device" })
      .waitFor({ state: "hidden" });
  };
  async function open(doc) {
    const file = p.waitForEvent("filechooser");
    await click("Open photo or project");
    await (
      await file
    ).setFiles({
      name: "gap.ricreates",
      mimeType: "application/json",
      buffer: Buffer.from(JSON.stringify(doc)),
    });
    await p.locator(".home").waitFor({ state: "hidden" });
    await p.locator(".shade").waitFor({ state: "hidden" });
  }
  const download = async (name) => {
    const wait = p.waitForEvent("download");
    await click(name);
    if (name === "Save project") await click("Download .ricreates");
    return readFile(await (await wait).path());
  };
  const save = async () => JSON.parse(await download("Save project"));
  const board = p.locator(".upper-canvas");
  const make = (x, y, w, h) => ({
    type: "rect",
    props: {
      left: x,
      top: y,
      width: w,
      height: h,
      fill: "#4455ff",
      strokeWidth: 0,
      label: "Box",
    },
  });
  const base = { ricreates: 1, title: "Gaps", W: 1000, H: 1000, selection: 0 };
  await open({
    ...base,
    layers: [
      make(200, 200, 100, 80),
      make(100, 400, 80, 100),
      make(720, 400, 120, 100),
      make(900, 100, 60, 80),
      make(900, 300, 60, 80),
    ],
  });
  for (const [action, key, expected] of [
    ["left", "left", 50],
    ["right", "left", 950],
    ["horizontal centers", "left", 500],
    ["top", "top", 40],
    ["bottom", "top", 960],
    ["vertical centers", "top", 500],
  ]) {
    await click("Align " + action);
    const result = await save();
    assert.equal(result.layers[0].props[key], expected);
    assert.equal(result.layers[1].props.left, 100);
    await click("Undo");
  }
  async function drag(x, y, axis, expected, gap) {
    const b = await board.boundingBox();
    const move = (u, v) =>
      p.mouse.move(b.x + (b.width * u) / 1000, b.y + (b.height * v) / 1000);
    await move(200, 200);
    await p.mouse.down();
    await move(x, y);
    const labels = await p
      .locator(".gapMeasure.equal." + axis + " output")
      .allTextContents();
    assert.deepEqual(labels, [gap + " px", gap + " px"]);
    await p.mouse.up();
    assert.equal(await p.locator(".gapMeasure").count(), 0);
    const result = await save();
    assert.ok(
      Math.abs(
        result.layers[0].props[axis === "x" ? "left" : "top"] - expected,
      ) < 0.01,
    );
    await click("Undo");
  }
  await drag(405, 400, "x", 400, 210);
  await drag(900, 505, "y", 500, 120);
  await click("Zoom in");
  await p.evaluate(
    () =>
      new Promise((resolve) =>
        requestAnimationFrame(() =>
          requestAnimationFrame(() => requestAnimationFrame(resolve)),
        ),
      ),
  );
  await drag(405, 400, "x", 400, 210);
  await click("Home");
  await p.locator(".home").waitFor();
  const src = await p.evaluate(() => {
    const c = document.createElement("canvas");
    c.width = c.height = 128;
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#808080";
    ctx.fillRect(0, 0, 128, 128);
    return c.toDataURL();
  });
  await open({
    ...base,
    W: 128,
    H: 128,
    layers: [
      {
        type: "image",
        src,
        props: { left: 64, top: 64, width: 128, height: 128, label: "Test" },
      },
    ],
  });
  const pixel = async () => {
    await click("Export");
    const bytes = await download("Download PNG");
    return p.evaluate(async (data) => {
      const img = new Image();
      img.src = "data:image/png;base64," + data;
      await img.decode();
      const ctx = document.createElement("canvas").getContext("2d");
      ctx.drawImage(img, 0, 0);
      return [...ctx.getImageData(64, 64, 1, 1).data];
    }, bytes.toString("base64"));
  };
  await p.getByText("Levels & Curves", { exact: true }).click();
  await click("Red");
  const graph = p.locator(".toneGraph");
  await graph.scrollIntoViewIfNeeded();
  const box = await graph.boundingBox();
  await graph.click({ position: { x: box.width * 0.5, y: box.height * 0.25 } });
  const rgb = await pixel();
  assert.ok(rgb[0] > 180 && rgb[1] === 128 && rgb[2] === 128);
  await click("Undo");
  assert.deepEqual(await pixel(), [128, 128, 128, 255]);
  await click("Redo");
  assert.deepEqual(await pixel(), rgb);
  await p.getByLabel("Gamma", { exact: true }).press("ArrowRight");
  const saved = await save();
  assert.equal(saved.layers[0].grade.gamma, 101);
  await click("Home");
  await p.locator(".home").waitFor();
  await open(saved);
  assert.ok((await pixel())[0] > 180);
  assert.deepEqual(errors, []);
  console.log(
    "Passed single alignment, measured gaps, equal spacing at two zoom levels, RGB curves, levels, undo and PNG export",
  );
} finally {
  await browser.close();
}
