import { chromium } from "playwright";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
const browser = await chromium.launch({ channel: "chrome" });
try {
  const p = await browser.newPage();
  p.setDefaultTimeout(8000);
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
  const color = () =>
    p
      .locator(".lower-canvas")
      .evaluate((el) => [...el.getContext("2d").getImageData(0, 0, 1, 1).data]);
  const check = async (rgba) => {
    await p.waitForFunction((expected) => {
      const el = document.querySelector(".lower-canvas");
      return (
        [...el.getContext("2d").getImageData(0, 0, 1, 1).data].join() ===
        expected.join()
      );
    }, rgba);
    assert.deepEqual(await color(), rgba);
  };
  const clear = [0, 0, 0, 0],
    red = [220, 32, 39, 255],
    blue = [0, 102, 204, 255];
  async function fill(name) {
    await click("Canvas background");
    await p
      .locator("article")
      .getByRole("button", { name, exact: true })
      .click();
    await click("Done");
  }
  await click("Transparent");
  await p.getByRole("button", { name: /Square post/ }).click();
  await check(clear);
  const chooser = p.waitForEvent("filechooser");
  await click("Add image layer");
  await (await chooser).setFiles("public/Lakeside.jpg");
  await p.locator(".uploads img").waitFor();
  assert.ok(await button("Remove BG").isEnabled());
  await p.locator(".view").click({ position: { x: 5, y: 5 } });
  assert.ok(await button("Remove BG").isDisabled());
  await p.keyboard.press("Delete");
  await p.locator(".upper-canvas").click();
  assert.ok(await button("Remove BG").isEnabled());
  await p.locator(".upper-canvas").click({ position: { x: 10, y: 10 } });
  assert.ok(await button("Remove BG").isDisabled());
  await fill("Red");
  await click("Undo");
  await check(clear);
  await click("Add page");
  await fill("Blue");
  await fill("White");
  await click("Undo");
  await check(blue);
  const wait = p.waitForEvent("download");
  await click("Save project");
  await click("Download .ricreates");
  const data = await readFile(await (await wait).path());
  async function verify() {
    await check(blue);
    await click("Redo");
    await check([255, 255, 255, 255]);
    await click("Undo");
    await click("Undo");
    await check(clear);
    await click("Page 1");
    await click("Redo");
    await check(red);
    await click("Undo");
    await check(clear);
    await click("Undo");
    await click("Layers");
    assert.equal(await p.locator(".layer").count(), 0);
    await click("Redo");
    await p.locator(".layer img").waitFor();
  }
  await click("Home");
  await p.locator(".recents img").waitFor();
  await p.reload();
  await p.locator(".recents img").click();
  await verify();
  await click("Home");
  await p.locator(".home").waitFor();
  const open = p.waitForEvent("filechooser");
  await click("Open photo or project");
  await (
    await open
  ).setFiles({
    name: "saved.ricreates",
    mimeType: "application/json",
    buffer: data,
  });
  await p.locator(".home").waitFor({ state: "hidden" });
  await verify();
  assert.deepEqual(errors, []);
  console.log(
    "Passed background, deselection and per-page undo/redo after local and file reopening",
  );
} finally {
  await browser.close();
}
