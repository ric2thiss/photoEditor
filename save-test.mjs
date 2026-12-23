import { chromium } from "playwright";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
const browser = await chromium.launch({ channel: "chrome" });
try {
  const p = await browser.newPage();
  p.setDefaultTimeout(8000);
  const downloads = [],
    errors = [];
  p.on("download", (d) => downloads.push(d));
  p.on("pageerror", (e) => errors.push(e.message));
  await p.goto(process.argv[2] || "http://localhost:5173");
  const btn = (name) => p.getByRole("button", { name, exact: true });
  const click = (name) => btn(name).click();
  const modal = p.getByRole("dialog", { name: "Save project" });
  await p.getByRole("button", { name: /Square post/ }).click();
  await click("Shapes");
  await click("Star");
  await click("Save project");
  await modal.waitFor();
  assert.ok(await btn("Download .ricreates").isVisible());
  await click("Save locally");
  await p.getByText(/Saved locally\./).waitFor();
  await p.reload();
  await p.locator(".recents img").click();
  await click("Layers");
  await p.locator(".layer").getByText("Star").waitFor();
  await click("Add page");
  await p.keyboard.press("Control+s");
  await modal.waitFor();
  await click("Save locally");
  await modal.waitFor({ state: "hidden" });
  for (const width of [320, 375, 480, 768, 1024, 1280]) {
    await p.setViewportSize({ width, height: 780 });
    assert.ok(await p.locator(".homeLabel").isVisible());
    const visible = await p.locator("header").evaluate((el) =>
      [...el.querySelectorAll("button")]
        .map((b) => b.getBoundingClientRect())
        .filter((r) => r.width > 0)
        .every(
          (r, i, rects) =>
            r.right <= window.innerWidth + 1 &&
            (!i || rects[i - 1].right <= r.left + 1),
        ),
    );
    assert.ok(visible, "Header overlap at " + width);
  }
  await click("Home");
  await p.locator(".recents img").waitFor();
  assert.equal(await p.locator(".recents img").count(), 1);
  await p.locator(".recents img").click();
  await btn("Page 2").waitFor();
  assert.equal(downloads.length, 0);
  await click("File");
  await p
    .getByRole("dialog")
    .getByRole("button", { name: "Save project" })
    .click();
  await modal.waitFor();
  const wait = p.waitForEvent("download");
  await click("Download .ricreates");
  const file = await wait;
  assert.equal(file.suggestedFilename(), "Untitled.ricreates");
  assert.equal(JSON.parse(await readFile(await file.path())).pages.length, 2);
  await click("File");
  await click("Back to Home");
  await p.locator(".recents img").waitFor();
  assert.equal(downloads.length, 1);
  assert.deepEqual(errors, []);
  console.log(
    "Passed local save, reload, save shortcut, Home navigation, explicit project download and responsive header",
  );
} finally {
  await browser.close();
}
