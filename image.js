import { toneTables } from "./tones";
import mjs from "./node_modules/onnxruntime-web/dist/ort-wasm-simd-threaded.mjs?url";
import wasmURL from "./node_modules/onnxruntime-web/dist/ort-wasm-simd-threaded.wasm?url";
export function surface(w, h) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return c.getContext("2d");
}
export function paint(img, values = {}) {
  const {
    Brightness: b = 0,
    Contrast: c = 0,
    Highlights: h = 0,
    Shadows: s = 0,
    Temperature: t = 0,
    Tint: i = 0,
    Saturation: a = 0,
    Vibrance: v = 0,
    Blur: r = 0,
    Vignette: g = 0,
    Exposure: e = 0,
  } = values;
  const { width: w, height: y } = img,
    ctx = surface(w, y);
  if (r) ctx.filter = "blur(" + r / 5 + "px)";
  ctx.drawImage(img, 0, 0);
  const tables = toneTables(values);
  const frame = ctx.getImageData(0, 0, w, y),
    d = frame.data,
    k = 2 ** (e / 50),
    factor = 2 ** (c / 75);
  for (let j = 0; j < d.length; j += 4) {
    const R = d[j],
      G = d[j + 1],
      B = d[j + 2],
      l = 0.299 * R + 0.587 * G + 0.114 * B,
      f = l / 255;
    const light =
      (l * k - 128) * factor + 128 + b + h * f * f + s * (1 - f) * (1 - f);
    const sat =
      (1 +
        a / 100 +
        (v / 100) * (1 - (Math.max(R, G, B) - Math.min(R, G, B)) / 255)) *
      factor *
      k;
    d[j] = light + (R - l) * sat + t * 0.6 + i * 0.2;
    d[j + 1] = light + (G - l) * sat - i * 0.5;
    d[j + 2] = light + (B - l) * sat - t * 0.6 + i * 0.2;
  }
  if (tables)
    for (let j = 0; j < d.length; j += 4) {
      d[j] = tables[0][d[j]];
      d[j + 1] = tables[1][d[j + 1]];
      d[j + 2] = tables[2][d[j + 2]];
    }
  if (values.sharpness || values.noise)
    enhancePixels(frame, values.sharpness || 0, values.noise || 0);
  ctx.putImageData(frame, 0, 0);
  if (g) {
    ctx.filter = "none";
    ctx.globalCompositeOperation = "source-atop";
    ctx.scale(w, y);
    let gradient = ctx.createRadialGradient(0.5, 0.5, 0.15, 0.5, 0.5, 0.71);
    gradient.addColorStop(0, "transparent");
    gradient.addColorStop(1, "rgba(0,0,0," + g / 100 + ")");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 1, 1);
  }
  return ctx.canvas;
}
const sessions = {};
export async function cut(img, tolerance) {
  const { width, height } = img,
    ctx = surface(width, height);
  ctx.drawImage(img, 0, 0);
  const general = tolerance === -1;
  if (tolerance > 0) {
    const frame = ctx.getImageData(0, 0, width, height),
      d = frame.data;
    for (let j = 0; j < d.length; j += 4)
      if (Math.hypot(d[j] - d[0], d[j + 1] - d[1], d[j + 2] - d[2]) < tolerance)
        d[j + 3] = 0;
    ctx.putImageData(frame, 0, 0);
  } else {
    const ort = await import("onnxruntime-web/wasm");
    ort.env.wasm.numThreads = 1;
    ort.env.wasm.wasmPaths = {
      wasm: new URL(wasmURL, location.href).href,
      mjs: new URL(mjs, location.href).href,
    };
    const session = (sessions[general] ??= await ort.InferenceSession.create(
      general ? "/silueta.onnx" : "/modnet.onnx",
      {
        executionProviders: ["wasm"],
      },
    ));
    const n = general ? 320 : 512,
      len = n * n,
      m = surface(n, n);
    m.drawImage(img, 0, 0, n, n);
    const f = m.getImageData(0, 0, n, n),
      x = new Float32Array(len * 3);
    for (let j = 0; j < len; j++)
      for (let c = 0; c < 3; c++)
        x[c * len + j] = general
          ? (f.data[4 * j + c] / 255 - [0.485, 0.456, 0.406][c]) /
            [0.229, 0.224, 0.225][c]
          : f.data[4 * j + c] / 127.5 - 1;
    const result = await session.run({
      [session.inputNames[0]]: new ort.Tensor("float32", x, [1, 3, n, n]),
    });
    const alpha = result[session.outputNames[0]].data;
    let lo = 0,
      hi = 1;
    if (general) {
      lo = 1;
      hi = 0;
      for (let v of alpha) {
        lo = Math.min(lo, v);
        hi = Math.max(hi, v);
      }
      if (hi - lo < 0.01)
        throw Error("No distinct subject found. Try a closer selection.");
    }
    for (let j = 0; j < len; j++)
      f.data[4 * j + 3] = (255 * (alpha[j] - lo)) / (hi - lo);
    m.putImageData(f, 0, 0);
    ctx.globalCompositeOperation = "destination-in";
    ctx.drawImage(m.canvas, 0, 0, width, height);
  }
  return ctx.canvas.toDataURL();
}

// Work from an unchanged three-row window. Smooth low-contrast noise and
// sharpen luminance only, without mixing transparent edges into the subject.
export function enhancePixels(frame, sharpness, noise) {
  const { width: w, height: h, data } = frame;
  const stride = w * 4;
  let prev = data.slice(0, stride),
    row = data.slice(stride, 2 * stride),
    next = new Uint8ClampedArray(stride);
  const gain = sharpness / 55,
    smooth = noise / 100;
  for (let y = 1; y < h - 1; y++) {
    next.set(data.subarray((y + 1) * stride, (y + 2) * stride));
    for (let x = 4; x < stride - 4; x += 4) {
      if (
        !row[x + 3] ||
        Math.min(prev[x + 3], next[x + 3], row[x - 1], row[x + 7]) <
          row[x + 3] * 0.8
      )
        continue;
      const dr = row[x] - (prev[x] + next[x] + row[x - 4] + row[x + 4]) * 0.25;
      const dg =
        row[x + 1] -
        (prev[x + 1] + next[x + 1] + row[x - 3] + row[x + 5]) * 0.25;
      const db =
        row[x + 2] -
        (prev[x + 2] + next[x + 2] + row[x - 2] + row[x + 6]) * 0.25;
      const detail = 0.299 * dr + 0.587 * dg + 0.114 * db;
      const edge = Math.min(1, Math.abs(detail) / 12);
      const boost = gain * Math.max(-18, Math.min(18, detail)) * edge;
      const reduction = smooth * (1 - edge);
      const i = y * stride + x;
      data[i] += boost - reduction * dr;
      data[i + 1] += boost - reduction * dg;
      data[i + 2] += boost - reduction * db;
    }
    const old = prev;
    prev = row;
    row = next;
    next = old;
  }
}
