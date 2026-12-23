import { PDFDocument } from "pdf-lib";
import assert from "node:assert/strict";
import { chromium } from "playwright";
import { readFile } from "node:fs/promises";
const browser = await chromium.launch({ channel: "chrome" });
try {
  const p = await browser.newPage({ viewport: { width: 1360, height: 880 } });
  const errors = [];
  p.on("pageerror", (e) => {
    console.log(e.message);
    errors.push(e.message);
  });
  p.on("console", (m) => {
    if (m.type() === "error") console.log(m.text().slice(0, 180));
  });
  p.setDefaultTimeout(20000);
  await p.goto(process.argv[2] || "http://localhost:5173");
  const btn = (name) => p.getByRole("button", { name, exact: true });
  const idle = () =>
    p
      .locator(".shade")
      .filter({ hasText: "Processing on device" })
      .waitFor({ state: "hidden" });
  const click = async (name) => {
    await btn(name).click();
    await idle();
  };
  const download = async (name) => {
    const wait = p.waitForEvent("download");
    await click(name);
    return readFile(await (await wait).path());
  };
  const save = async () => {
    await click("Save project");
    return download("Download .ricreates");
  };
  const png = async () => {
    await click("Export");
    return download("Download PNG");
  };
  const board = p.locator(".lower-canvas");
  const capture = async (name) => {
    if (process.argv[3])
      await board.screenshot({ path: "check" + name + ".png" });
  };
  const input = p.waitForEvent("filechooser");
  await click("Edit a photo");
  await (await input).setFiles(process.argv[3] || "public/Lakeside.jpg");
  await p.locator(".home").waitFor({ state: "hidden" });
  await idle();
  await click("Attire");
  if (process.argv[3]) {
    for (const [label, w, h, count] of [
      ["1 × 1 in", 300, 300, 8],
      ["Passport · 35 × 45 mm", 413, 531, 5],
      ["2 × 2 in", 600, 600, 2],
    ]) {
      await p.getByLabel("ID photo size").selectOption({ label });
      await idle();
      await p.getByText("Face centered · " + w + " × " + h + " px").waitFor();
      const framed = await png();
      assert.equal(framed.readUInt32BE(16), w);
      assert.equal(framed.readUInt32BE(20), h);
      await click("Print ID sheet");
      await p.getByLabel("Copies on one sheet").selectOption(String(count));
      assert.equal(await p.locator(".paperPreview image").count(), count);
      const pdf = await PDFDocument.load(await download("Download PDF"));
      assert.equal(pdf.getPageCount(), 1);
      await click("Close");
      console.log("Verified", label, count, "copies");
    }
    await click("Blue ID background");
    await click("Apply ID background");
    await p.getByText("ID background changed to #2472ce").waitFor();
    await capture("Blue");
    assert.equal(JSON.parse(await save()).background, "#2472ce");
    await click("White ID background");
  } else {
    await p.getByLabel("ID photo size").selectOption({ label: "2 × 2 in" });
    await idle();
  }
  await click("Navy suit");
  if (process.argv[3]) {
    await p.getByText("Fitted to face and shoulders").waitFor();
    await click("Remove ID background");
    await p.getByText("ID background changed to white").waitFor();
    await click("Black tuxedo");
    await capture("Tux");
    await click("Ivory blazer");
    await click("Auto-fit outfit");
    await capture("Ivory");
    await click("Navy suit");
  }
  await capture("Suit");
  const Navy = await png();
  assert.equal(Navy.readUInt32BE(16), 600);
  await click("Charcoal blazer");
  await capture("Blazer");
  assert.ok(!(await png()).equals(Navy));
  await click("Layers");
  assert.equal(await p.locator(".layer").count(), 2);
  await click("Enhance");
  const original = await png();
  await click("Enhance photo");
  const enhanced = await png();
  assert.ok(!original.equals(enhanced));
  await click("Undo");
  assert.ok(original.equals(await png()));
  await click("Redo");
  assert.ok(enhanced.equals(await png()));
  await click("Enhance resolution");
  const enlarged = await png();
  assert.equal(enlarged.readUInt32BE(16), 1200);
  const doc = JSON.parse(await save());
  assert.equal(doc.layers.length, 2);
  assert.ok(doc.layers.every((l) => l.props.visible));
  assert.equal(doc.layers[0].grade.sharpness, 40);
  assert.equal(doc.layers[1].props.attire, "Charcoal blazer");
  if (process.argv[3]) {
    assert.equal(doc.background, "#ffffff");
    assert.ok(doc.layers[0].original);
    assert.notEqual(doc.layers[0].src, doc.layers[0].original);
  }
  await click("Home");
  await p.getByRole("button", { name: /Square post/ }).click();
  await click("Text");
  await click("Add text");
  await p.keyboard.type("Ricreates");
  await p.keyboard.press("Escape");
  await p.getByLabel("Upload font").setInputFiles({
    name: "Studio Serif.woff2",
    mimeType: "font/woff2",
    buffer: await readFile(
      "node_modules/@fontsource/lora/files/lora-latin-700-normal.woff2",
    ),
  });
  await p.getByText("Studio Serif", { exact: true }).waitFor();
  const plain = await png();
  await click("Shadow");
  const shadow = await png();
  assert.ok(!plain.equals(shadow));
  await click("Glow");
  const glow = await png();
  assert.ok(!shadow.equals(glow));
  await click("Neon");
  const neon = await png();
  assert.ok(!glow.equals(neon));
  await click("Arch up");
  const arch = await png();
  assert.ok(!neon.equals(arch));
  await capture("Neon");
  await click("Arch down");
  assert.ok(!(await png()).equals(arch));
  await click("Undo");
  assert.ok((await png()).equals(arch));
  await p.locator("button.name").click();
  await p.locator("input[name=doc]").fill("Neon typography");
  await click("Rename");
  const saved = await save();
  const parsed = JSON.parse(saved);
  assert.equal(parsed.fonts.length, 1);
  assert.equal(parsed.layers[0].props.bend, 60);
  await p.reload();
  const recent = p.locator(".recents span").first();
  await recent.waitFor();
  assert.equal(await recent.textContent(), "Neon typography");
  await recent.click();
  await idle();
  assert.ok((await png()).equals(arch), "Local reopen differs");
  await p.reload();
  const chooser = p.waitForEvent("filechooser");
  await click("Open photo or project");
  await (
    await chooser
  ).setFiles({
    name: "font.ricreates",
    mimeType: "application/json",
    buffer: saved,
  });
  await p.locator(".home").waitFor({ state: "hidden" });
  await idle();
  assert.ok((await png()).equals(arch), "File reopen differs");
  assert.deepEqual(errors, []);
  console.log(
    "Passed attire, enhancement, original layers, uploaded font, shadow/glow/neon, curve, undo, local and portable reload",
  );
} finally {
  await browser.close();
}
