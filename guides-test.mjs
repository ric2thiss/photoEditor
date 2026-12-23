import { chromium } from "playwright";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
const browser = await chromium.launch({ channel: "chrome" });
try {
  const p = await browser.newPage();
  p.setDefaultTimeout(15000);
  p.on("console", (m) => {
    if (m.type() === "error") console.log(m.text().slice(0, 250));
  });
  const errors = [];
  p.on("pageerror", (e) => {
    console.log(e.message);
    errors.push(e.message);
  });
  await p.goto(process.argv[2] || "http://localhost:5173");
  const button = (name) => p.getByRole("button", { name, exact: true });
  const click = async (name) => {
    await button(name).click();
    await p
      .locator(".shade")
      .filter({ hasText: "Processing on device" })
      .waitFor({ state: "hidden" });
  };
  const download = async (name) => {
    const wait = p.waitForEvent("download");
    await click(name);
    if (name === "Save project") await click("Download .ricreates");
    return readFile(await (await wait).path());
  };
  const save = async () => JSON.parse(await download("Save project"));
  const png = async () => {
    await click("Export");
    return download("Download PNG");
  };
  const board = p.locator(".upper-canvas");
  const drag = async (x, y, X, Y) => {
    await p.mouse.move(x, y);
    await p.mouse.down();
    await p.mouse.move(X, Y, { steps: 8 });
    await p.mouse.up();
  };
  await p.getByRole("button", { name: /Square post/ }).click();
  await click("Shapes");
  await click("Star");
  const before = await png();
  await click("Rulers");
  await p.locator(".topRule text").first().waitFor();
  let b = await board.boundingBox(),
    top = await p.locator(".topRule").boundingBox(),
    left = await p.locator(".leftRule").boundingBox();
  const X = (f) => b.x + b.width * f,
    Y = (f) => b.y + b.height * f;
  await drag(X(0.4), top.y + 12, X(0.4), Y(0.25));
  await drag(left.x + 12, Y(0.6), X(0.7), Y(0.6));
  const lines = p.locator(".pageGuide");
  assert.equal(await lines.count(), 2);
  const doc = await save();
  const [gy, gx] = doc.guides;
  assert.ok(Math.abs(gy.at - 270) < 4 && Math.abs(gx.at - 756) < 4);
  assert.ok(before.equals(await png()));
  await click("Guides");
  await click("Lock all");
  await click("Close");
  assert.equal(
    await lines.first().evaluate((el) => getComputedStyle(el).pointerEvents),
    "none",
  );
  await drag(X(0.5), Y(0.5), X(0.7) + 3, Y(0.25) + 3);
  const snapped = (await save()).layers[0].props;
  assert.ok(
    Math.abs(snapped.left - gx.at) < 0.01 &&
      Math.abs(snapped.top - gy.at) < 0.01,
  );
  await click("Undo");
  await p.keyboard.press("Control+;");
  assert.equal(await lines.count(), 0);
  await drag(X(0.5), Y(0.5), X(0.7) + 3, Y(0.25) + 3);
  assert.ok(Math.abs((await save()).layers[0].props.left - gx.at) > 1);
  await click("Undo");
  await click("Undo");
  assert.equal(await lines.count(), 2);
  await click("Add page");
  assert.equal(await lines.count(), 0);
  await click("Page 1");
  await click("Guides");
  await click("Unlock all");
  await click("Hide horizontal guide 1");
  await click("Remove vertical guide 2");
  await click("Show horizontal guide 1");
  await click("Close");
  assert.equal(await lines.count(), 1);
  b = await board.boundingBox();
  const line = await lines.first().boundingBox();
  await drag(line.x + 22, line.y + 4, X(0.1), Y(0.35));
  const moved = (await save()).pages[0].guides[0].at;
  assert.ok(Math.abs(moved - 378) < 4, String(moved));
  await click("Home");
  await p.locator(".recents img").waitFor();
  await p.reload();
  await p.locator(".recents img").click();
  await lines.first().waitFor();
  await p.keyboard.press("1");
  await p.locator(".view").evaluate((v) => v.scrollBy(50, 100));
  await p.waitForFunction(() => {
    const board = document.querySelector(".board").getBoundingClientRect(),
      line = document.querySelector(".pageGuide").getBoundingClientRect();
    return board.width === 1080 && Math.abs(line.y + 4.5 - board.y - 378) < 4;
  });
  await click("Fit to screen");
  await p.waitForFunction(
    () => document.querySelector(".board").clientWidth < 700,
  );
  const last = await lines.first().boundingBox();
  await drag(last.x + 30, last.y + 4, last.x + 30, top.y + 12);
  assert.equal(await lines.count(), 0);
  await click("Undo");
  assert.equal(await lines.count(), 1);
  await click("Guides");
  const pos = p.getByLabel("Position of horizontal guide 1");
  await pos.fill("333");
  await pos.press("Enter");
  await click("Lock horizontal guide 1");
  await click("Close");
  const data = await download("Save project");
  await click("Home");
  await p.locator(".home").waitFor();
  const chooser = p.waitForEvent("filechooser");
  await click("Open photo or project");
  await (
    await chooser
  ).setFiles({
    name: "guides.ricreates",
    mimeType: "application/json",
    buffer: data,
  });
  await p.locator(".home").waitFor({ state: "hidden" });
  await click("Guides");
  assert.equal(await pos.inputValue(), "333");
  assert.ok(await pos.isDisabled());
  await click("Unlock all");
  await click("Remove unlocked guides");
  await click("Close");
  assert.equal(await lines.count(), 0);
  assert.deepEqual(errors, []);
  console.log(
    "Passed ruler drags, moving and removing guides, lock, hide, snap, page isolation, local history, export and zoom/scroll alignment",
  );
} finally {
  await browser.close();
}
