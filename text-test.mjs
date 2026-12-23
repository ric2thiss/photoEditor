import { chromium } from "playwright";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
const browser = await chromium.launch({ channel: "chrome" });
try {
  const p = await browser.newPage();
  const errors = [];
  p.on("pageerror", (e) => {
    console.log(e.message);
    errors.push(e.message);
  });
  p.setDefaultTimeout(8000);
  await p.goto(process.argv[2] || "http://localhost:5173");
  const btn = (name) => p.getByRole("button", { name, exact: true });
  const click = (name) => btn(name).click();
  const key = (k) => p.keyboard.press(k);
  const download = async (name) => {
    const wait = p.waitForEvent("download");
    await click(name);
    return readFile(await (await wait).path());
  };
  const save = async () => {
    await click("Save project");
    return JSON.parse(await download("Download .ricreates"));
  };
  const field = (name) => p.getByLabel(name, { exact: true });
  for (const width of [320, 390, 768, 1024, 1280]) {
    await p.setViewportSize({ width, height: 850 });
    assert.ok(
      await p
        .locator(".fillChoice")
        .first()
        .evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
      "background picker overflow at " + width,
    );
  }
  await click("Mint");
  await click("Transparent");
  assert.equal(await btn("Transparent").getAttribute("aria-pressed"), "true");
  await click("Color");
  assert.equal(await btn("Mint").getAttribute("aria-pressed"), "true");
  await field("Background hex color").fill("#fed");
  await key("Enter");
  await p.locator(".presets button").first().click();
  await click("Text");
  await click("Signature");
  await btn("Font family").waitFor();
  await p.keyboard.type("Hello!");
  await key("Backspace");
  await key("Home");
  await key("Delete");
  await key("Escape");
  await click("Font family");
  await field("Search fonts").fill("cursive");
  await key("Backspace");
  await click("Pacifico");
  await p.waitForFunction(() =>
    document.querySelector(".fontCurrent").innerText.includes("Pacifico"),
  );
  await click("Italic");
  await click("Underline");
  await click("Align text right");
  await click("Highlight");
  for (const [name, value] of [
    ["Line height", "1.5"],
    ["Letter spacing", "50"],
    ["Outline width", "3"],
    ["Font size", "70"],
  ]) {
    const input = field(name);
    await input.fill("");
    await input.press("Backspace");
    await input.fill(value);
    await input.press("Enter");
  }
  const doc = await save();
  assert.equal(doc.background, "#ffeedd");
  const props = doc.layers[0].props;
  for (const [k, v] of Object.entries({
    text: "ello",
    fontFamily: "Pacifico",
    fontSize: 70,
    fontStyle: "italic",
    underline: true,
    textAlign: "right",
    textBackgroundColor: "#ffeb87",
    lineHeight: 1.5,
    charSpacing: 50,
    strokeWidth: 3,
  }))
    assert.equal(props[k], v, k);
  await click("Export");
  const first = await download("Download PNG");
  await click("Home");
  await p.locator(".recents img").click();
  await click("Export");
  assert.ok(first.equals(await download("Download PNG")));
  await click("Layers");
  const count = async (n) => {
    await p.waitForFunction(
      (n) => document.querySelectorAll(".layer").length === n,
      n,
    );
  };
  await count(1);
  await p.locator(".view").click({ position: { x: 4, y: 5 } });
  await key("Delete");
  await key("Backspace");
  await count(1);
  await p.locator(".layer button").first().click();
  await key("Backspace");
  await count(0);
  await click("Undo");
  await count(1);
  await click("Shapes");
  await click("Star");
  await click("Layers");
  await key("Control+a");
  await key("Backspace");
  await count(0);
  await click("Undo");
  await count(2);
  await key("Control+a");
  await click("Group");
  await count(1);
  await key("Delete");
  await count(0);
  await click("Undo");
  await count(1);
  await key("Backspace");
  await count(0);
  assert.deepEqual(errors, []);
  console.log(
    "Passed background picker, styled text and pixel-identical reload, safe editing and deletion of single, multiple and grouped layers",
  );
} finally {
  await browser.close();
}
